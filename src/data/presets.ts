// 3 个示例客户：用来展示“不同客户，诊断结果完全不同”。画像为示例假设，非真实企业。
import type { Profile, Role } from '../engine/types'
import { ROLES } from './options'

export const defaultSalary = (): Record<Role, number> =>
  Object.fromEntries(ROLES.map((r) => [r.id, r.defaultSalary])) as Record<Role, number>

export const EMPTY_PROFILE: Profile = {
  name: '新客户',
  platforms: ['amazon'],
  regions: ['us'],
  category: 'home',
  model: 'curated',
  fulfillment: 'platform',
  gmvBand: '10m-50m',
  skuCount: 200,
  ordersBand: '3k-10k',
  team: { ops: 3, ads: 1, design: 1, cs: 1, supply: 1, finance: 1 },
  salary: defaultSalary(),
  erp: 'none',
  hasBI: false,
  officialTools: [],
  pains: {},
}

export const PRESETS: { id: 'A' | 'B' | 'C'; title: string; tagline: string; profile: Profile }[] = [
  {
    id: 'A',
    title: 'A. 深圳 3C 精品大卖',
    tagline: 'Amazon 美欧日 + 独立站，SKU 300，60 人，用领星',
    profile: {
      name: '深圳 3C 精品大卖',
      platforms: ['amazon', 'shopify'],
      regions: ['us', 'eu', 'jp'],
      category: '3c',
      model: 'boutique',
      fulfillment: 'mixed',
      gmvBand: '200m-1b',
      skuCount: 300,
      ordersBand: '50k-200k',
      team: { ops: 18, ads: 10, design: 8, cs: 8, supply: 8, finance: 8 },
      salary: { ...defaultSalary(), ops: 15_000, ads: 16_000, design: 12_000, cs: 7_500 },
      erp: 'lingxing',
      hasBI: true,
      officialTools: ['amzListing', 'amzAds', 'amzAssistant'],
      pains: { adWaste: 2, dataSilo: 2, profit: 1, compliance: 1 },
    },
  },
  {
    id: 'B',
    title: 'B. 宁波工贸一体小家电',
    tagline: 'Amazon 美国 + TikTok Shop 美国，SKU 40，15 人，大件走海外仓',
    profile: {
      name: '宁波工贸一体小家电',
      platforms: ['amazon', 'tiktok'],
      regions: ['us'],
      category: 'appliance',
      model: 'factory',
      fulfillment: 'overseas',
      gmvBand: '50m-200m',
      skuCount: 40,
      ordersBand: '10k-50k',
      team: { ops: 4, ads: 2, design: 2, cs: 2, supply: 3, finance: 2 },
      salary: defaultSalary(),
      erp: 'jijia',
      hasBI: false,
      officialTools: ['amzListing', 'ttsAutoAds'],
      pains: { profit: 2, stock: 2, recon: 1 },
    },
  },
  {
    id: 'C',
    title: 'C. 义乌铺货型小卖',
    tagline: 'Temu + Shopee + TikTok Shop，SKU 3000，6 人，无 ERP',
    profile: {
      name: '义乌铺货型小卖',
      platforms: ['temu', 'shopee', 'tiktok'],
      regions: ['us', 'sea'],
      category: 'home',
      model: 'mass',
      fulfillment: 'direct',
      gmvBand: '10m-50m',
      skuCount: 3000,
      ordersBand: '10k-50k',
      team: { ops: 3, ads: 0, design: 1, cs: 1, supply: 1, finance: 0 },
      salary: { ...defaultSalary(), ops: 8_000, design: 7_000, cs: 5_500, supply: 7_000 },
      erp: 'none',
      hasBI: false,
      officialTools: ['temuManaged', 'shopeeChat'],
      pains: { dataSilo: 2, creative: 1, cs: 1 },
    },
  },
]
