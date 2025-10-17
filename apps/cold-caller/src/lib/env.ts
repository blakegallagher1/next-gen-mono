const required = ["OPENAI_API_KEY", "OPENAI_REALTIME_MODEL", "OPENAI_VOICE"] as const;

type RequiredKey = (typeof required)[number];

type Env = Record<RequiredKey, string> & {
  TWILIO_ACCOUNT_SID?: string;
  TWILIO_AUTH_TOKEN?: string;
  TWILIO_CALLER_ID?: string;
  TWILIO_WEBHOOK_URL?: string;
  VOICE_BRIDGE_URL?: string;
  VOICE_BRIDGE_API_KEY?: string;
};

const cache: Partial<Env> = {};

export function env(name: RequiredKey): string;
export function env(name: keyof Env): string | undefined;
export function env(name: keyof Env) {
  if (cache[name]) return cache[name];
  const value = process.env[name];
  if (required.includes(name as RequiredKey) && !value) {
    throw new Error(`Missing required environment variable ${name}`);
  }
  if (value) {
    cache[name] = value;
  }
  return value;
}

export function optionalEnv(name: keyof Env): string | undefined {
  return env(name);
}
