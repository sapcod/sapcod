export interface IntegrationsConfig {
  razorpay: {
    enabled: boolean;
    mode: 'test' | 'live';
    keyId: string;
    keySecret: string;
  };
  cashfree: {
    enabled: boolean;
    mode: 'sandbox' | 'production';
    appId: string;
    secretKey: string;
  };
  email: {
    smtpHost: string;
    smtpPort: string;
    smtpUser: string;
    smtpPass: string;
    adminEmail: string;
  };
  googleMeet: {
    enabled: boolean;
    calendarLink: string;
    apiKey: string;
  };
  telegram: {
    enabled: boolean;
    botToken: string;
    chatId: string;
  };
  raiaDemo?: {
    gateEnabled: boolean;
    exitFeedbackEnabled: boolean;
    syncLeadsToSapcod: boolean;
  };
}

export function getDefaultIntegrations(): IntegrationsConfig {
  return {
    razorpay: {
      enabled: true,
      mode: 'test',
      keyId: '',
      keySecret: '',
    },
    cashfree: {
      enabled: true,
      mode: 'sandbox',
      appId: '',
      secretKey: '',
    },
    email: {
      smtpHost: 'smtp.gmail.com',
      smtpPort: '465',
      smtpUser: 'sapcod.com@gmail.com',
      smtpPass: '',
      adminEmail: 'sapcod.com@gmail.com',
    },
    googleMeet: {
      enabled: true,
      calendarLink:
        'https://calendar.google.com/calendar/render?action=TEMPLATE&text=SapCod+15-Min+Strategy+Call&add=sapcod.com@gmail.com',
      apiKey: '',
    },
    telegram: {
      enabled: false,
      botToken: '',
      chatId: '',
    },
    raiaDemo: {
      gateEnabled: true,
      exitFeedbackEnabled: true,
      syncLeadsToSapcod: true,
    },
  };
}
