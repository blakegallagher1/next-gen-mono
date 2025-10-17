const MULAW_BIAS = 0x84;
const CLIP = 32635;

function decodeSample(value: number) {
  value = ~value;
  const sign = value & 0x80;
  let exponent = (value >> 4) & 0x07;
  let mantissa = value & 0x0f;
  mantissa |= 0x10;
  let sample = (mantissa << (exponent + 3)) - MULAW_BIAS;
  if (sign !== 0) sample = -sample;
  return sample;
}

function encodeSample(sample: number) {
  let sign = (sample >> 8) & 0x80;
  if (sign !== 0) {
    sample = -sample;
  }
  if (sample > CLIP) {
    sample = CLIP;
  }
  sample += MULAW_BIAS;
  let exponent = 7;
  for (let expMask = 0x4000; (sample & expMask) === 0 && exponent > 0; expMask >>= 1) {
    exponent--;
  }
  const mantissa = (sample >> (exponent + 3)) & 0x0f;
  const muLawByte = ~(sign | (exponent << 4) | mantissa);
  return muLawByte & 0xff;
}

export function decodeMuLaw(base64: string): Int16Array {
  const buffer = Buffer.from(base64, "base64");
  const samples = new Int16Array(buffer.length);
  for (let i = 0; i < buffer.length; i++) {
    samples[i] = decodeSample(buffer[i]);
  }
  return samples;
}

export function encodeMuLaw(samples: Int16Array): string {
  const buffer = Buffer.alloc(samples.length);
  for (let i = 0; i < samples.length; i++) {
    buffer[i] = encodeSample(samples[i]);
  }
  return buffer.toString("base64");
}

export function resamplePCM(
  samples: Int16Array,
  fromSampleRate: number,
  toSampleRate: number
): Int16Array {
  if (fromSampleRate === toSampleRate) {
    return samples;
  }
  const ratio = toSampleRate / fromSampleRate;
  const newLength = Math.round(samples.length * ratio);
  const output = new Int16Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const position = i / ratio;
    const lowIndex = Math.floor(position);
    const highIndex = Math.min(lowIndex + 1, samples.length - 1);
    const weight = position - lowIndex;
    const sample = samples[lowIndex] * (1 - weight) + samples[highIndex] * weight;
    output[i] = sample;
  }
  return output;
}
