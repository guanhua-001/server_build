/**
 * Institution.extra（TEXT）字段存储的 JSON 结构（会员中心 /member/institution）
 *
 * 注意：
 * - 数据库字段仍为字符串（JSON.stringify 后保存）
 * - 这里仅提供“实体类型”定义，便于后端/前端协作与维护
 */

export type Phase1BeWardFacilityImage = {
  /** 图片名称（用户输入） */
  name: string;
  /** 图片 URL（COS 临时/永久 URL） */
  url: string;
  /** COS key（用于删除/续签） */
  key?: string;
  /** 原始文件名（保留中文） */
  originalName?: string;
};

export type Phase1BeWardExtra = {
  // 基本信息
  startType?: string;
  startYearMonth?: string; // YYYY-MM
  observeBeds?: string;
  canIncreaseTo?: string;
  rescueBeds?: string;
  floorAddress?: string;

  // 联系方式
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;

  // 环境设施
  facilityImages?: Phase1BeWardFacilityImage[];

  // 项目经验
  bePreTrials?: string;
  beFormalTrials?: string;
  nmpaCheckedProjects?: string;
  projectExperienceTypes?: string;
  capableDepartments?: string;
  serviceScope?: string;
  alsoCanDoProjects?: string;

  // 研究团队
  researchTeam?: string;
};

export type InstitutionExtraJson = {
  regionCode?: string;
  cityCode?: string;
  district?: string;
  districtCode?: string;
  type?: string;
  levelText?: string;
  foundedYear?: string;
  code?: string;
  website?: string;
  tags?: string[];

  bedCount?: string;
  departments?: string;
  specialties?: string;
  achievements?: string;

  qualifications?: unknown[];

  totalStaff?: string;
  doctors?: string;
  nurses?: string;
  researchers?: string;

  /** 联系人信息（数组） */
  principalInvestigators?: Array<{
    id: string;
    name: string;
    title: string;
    phone: string;
    email: string;
  }>;

  /** Ⅰ期/BE 临床试验病房 */
  phase1BeWard?: Phase1BeWardExtra;

  [key: string]: unknown;
};


