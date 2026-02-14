/**
 * Institution.extra（TEXT）字段中存储的 JSON 结构（Website 会员中心 /member/institution）
 *
 * 说明：
 * - 后端目前不对 extraJson 做强校验，只做透传存储
 * - 这里提供“实体类型”用于约束/文档化字段结构，避免前后端字段漂移
 */

export interface InstitutionContactExtra {
  id: string;
  name: string;
  title: string;
  phone: string;
  email: string;
}

export interface Phase1BeFacilityImageExtra {
  id?: string;
  /** 图片名称（用户输入） */
  name?: string;
  /** 已上传的 URL */
  url?: string;
  /** COS key */
  key?: string;
  /** 原始文件名（含中文） */
  originalName?: string;
}

export interface Phase1BeWardExtra {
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
  facilityImages?: Phase1BeFacilityImageExtra[];

  // 项目经验（文本域）
  bePreTrials?: string;
  beFormalTrials?: string;
  nmpaCheckedProjects?: string;
  projectExperienceTypes?: string;
  capableDepartments?: string;
  serviceScope?: string;
  alsoCanDoProjects?: string;
  researchTeam?: string;
}

export interface InstitutionExtraJson {
  // 地区/机构基础扩展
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

  // 机构详情扩展
  bedCount?: string;
  departments?: string;
  specialties?: string;
  achievements?: string;

  // 人员信息（新格式：数组）
  principalInvestigators?: InstitutionContactExtra[];

  // Ⅰ期/BE 临床试验病房（新 tab）
  phase1BeWard?: Phase1BeWardExtra;

  // 兼容其它未知字段
  [key: string]: unknown;
}


