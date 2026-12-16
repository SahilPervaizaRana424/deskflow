// Centralized pricing plan definitions.
// Update here and all endpoints reflect the change automatically.
const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    billingPeriod: 'month',
    features: [
      'Up to 2 agents',
      'Up to 100 tickets/month',
      'Email support',
      'Basic reporting',
    ],
    limits: {
      agents: 2,
      tickets: 100,
    },
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 29,
    billingPeriod: 'month',
    features: [
      'Up to 10 agents',
      'Up to 1,000 tickets/month',
      'Priority email & chat support',
      'Advanced reporting',
      'Custom ticket fields',
      'API access',
    ],
    limits: {
      agents: 10,
      tickets: 1000,
    },
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: null,
    billingPeriod: 'custom',
    features: [
      'Unlimited agents',
      'Unlimited tickets',
      'Dedicated support',
      'SLA guarantees',
      'Custom integrations',
      'SSO / SAML',
      'Audit logs',
    ],
    limits: {
      agents: null,
      tickets: null,
    },
  },
];

module.exports = PLANS;
