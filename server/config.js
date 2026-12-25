import 'dotenv/config'

const env = process.env

export const config = {
  port: Number(env.PORT || 4000),
  nodeEnv: env.NODE_ENV || 'development',
  jwtSecret: env.JWT_SECRET || 'kalasphere-demo-session-secret-not-for-production',
  supabase: {
    url: env.VITE_SUPABASE_URL || '',
    anonKey: env.VITE_SUPABASE_ANON_KEY || '',
    serviceKey: env.SUPABASE_SERVICE_ROLE_KEY || '',
    get configured() {
      return Boolean(this.url && this.anonKey)
    },
  },
  gemini: {
    apiKey: env.GEMINI_API_KEY || '',
    model: env.GEMINI_MODEL || 'gemini-2.0-flash',
    get configured() {
      return Boolean(this.apiKey)
    },
  },
  razorpay: {
    keyId: env.RAZORPAY_KEY_ID || '',
    keySecret: env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: env.RAZORPAY_WEBHOOK_SECRET || '',
    get configured() {
      return Boolean(this.keyId && this.keySecret)
    },
  },
  prices: {
    allAccessMonthly: Number(env.PRICE_ALL_ACCESS_MONTHLY || 199),
    allAccessYearly: Number(env.PRICE_ALL_ACCESS_YEARLY || 1499),
    creatorMin: 29,
    creatorMax: 299,
    platformFeePercent: 20,
  },
  demoMode: !env.SUPABASE_SERVICE_ROLE_KEY,
}
