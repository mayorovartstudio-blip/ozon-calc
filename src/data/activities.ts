import { Activity, SubActivity } from '../types';

// Под-под-активности для Кредитной карты
const KK_SUB_OFFERS: SubActivity[] = [
  { key: 'scoring_cross_kk', name: 'Скоринг по кросс КК с ГУ', rate: 250 },
  { key: 'sign_cross_kk', name: 'Подписание договора по кросс КК', rate: 250 },
  { key: 'trans_cross_kk', name: 'Транзакция по кросс КК', rate: 1000 },
];

// Единая под-активность "Кредитная карта" с вложенностью
const KK_OFFER: SubActivity = {
  key: 'cross_kk',
  name: 'Кредитная карта',
  rate: 0,
  subOffers: KK_SUB_OFFERS,
};

// РФ категории
const RF_SUB: SubActivity[] = [
  { key: 'insurance', name: 'Страхование', rate: 80 },
  { key: 'premium', name: 'Премиум', rate: 115 },
  { key: 'cross_rko', name: 'Кросс РКО', rate: 1724 },
  { key: 'b2c_login_day', name: 'B2C залогин в день', rate: 184, connectedRate: 125 },
  { key: 'trv_debit', name: 'TRV дебетовые', rate: 252 },
  KK_OFFER,
];

const VNZH_SUB: SubActivity[] = [
  { key: 'insurance', name: 'Страхование', rate: 80 },
  { key: 'premium', name: 'Премиум', rate: 115 },
  { key: 'b2c_login_day', name: 'B2C залогин в день', rate: 184, connectedRate: 125 },
  { key: 'trv_debit', name: 'TRV дебетовые', rate: 252 },
];

const NO_VNZH_SUB: SubActivity[] = [
  { key: 'premium', name: 'Премиум', rate: 115 },
  { key: 'b2c_login_day', name: 'B2C залогин в день', rate: 184, connectedRate: 125 },
  { key: 'trv_debit', name: 'TRV дебетовые', rate: 252 },
];

const RF_WITH_CROSS_BK: SubActivity[] = [
  ...RF_SUB,
  { key: 'cross_bk', name: 'Кросс БК', rate: 115 },
];

const VNZH_WITH_CROSS_BK: SubActivity[] = [
  ...VNZH_SUB,
  { key: 'cross_bk', name: 'Кросс БК', rate: 115 },
];

const NO_VNZH_WITH_CROSS_BK: SubActivity[] = [
  ...NO_VNZH_SUB,
  { key: 'cross_bk', name: 'Кросс БК', rate: 115 },
];

// РКО — с вложенной КК
const RKO_SUB: SubActivity[] = [
  { key: 'b2b_login', name: 'B2B залогин в день', rate: 210 },
  { key: 'activate_bk', name: 'Активация бизнес карты', rate: 415 },
  { key: 'trv_business', name: 'Транзакция по БК', rate: 400 },
  KK_OFFER,
];

export const ACTIVITIES: Activity[] = [
  {
    key: 'card',
    name: 'Карта',
    icon: 'CreditCardOutlined',
    color: '#1890ff',
    description: 'Дебетовые карты и кросс-продажи',
    clientType: 'phys',
    categories: {
      rf: RF_SUB,
      vnzh: VNZH_SUB,
      no_vnzh: NO_VNZH_SUB,
    },
    subActivities: [],
  },
  {
    key: 'upgrade',
    name: 'Повышение',
    icon: 'RiseOutlined',
    color: '#52c41a',
    description: 'Повышение уровня клиента',
    clientType: 'phys',
    categories: {
      rf: RF_WITH_CROSS_BK,
      vnzh: VNZH_WITH_CROSS_BK,
      no_vnzh: NO_VNZH_WITH_CROSS_BK,
    },
    subActivities: [],
  },
  {
    key: 'ns',
    name: 'НС',
    icon: 'FundOutlined',
    color: '#722ed1',
    description: 'Накопительный счёт',
    clientType: 'phys',
    categories: {
      rf: RF_WITH_CROSS_BK,
      vnzh: VNZH_WITH_CROSS_BK,
      no_vnzh: NO_VNZH_WITH_CROSS_BK,
    },
    subActivities: [],
  },
  {
    key: 'rko',
    name: 'РКО',
    icon: 'BankOutlined',
    color: '#fa8c16',
    description: 'Расчётно-кассовое обслуживание',
    clientType: 'jur',
    subActivities: RKO_SUB,
  },
];