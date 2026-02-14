"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function (o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function () { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function (o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function (o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function (o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function (o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const dotenv_1 = __importDefault(require("dotenv"));
const bcrypt = __importStar(require("bcryptjs"));
const adapter_mariadb_1 = require("@prisma/adapter-mariadb");
const crypto_1 = __importDefault(require("crypto"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../.env') });
if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set');
}
const adapter = new adapter_mariadb_1.PrismaMariaDb(process.env.DATABASE_URL);
const prisma = new client_1.PrismaClient({ adapter });
async function seedRegions() {
    const chinaDivision = require('china-division');
    const provinces = chinaDivision.provinces || [];
    const cities = chinaDivision.cities || [];
    const areas = chinaDivision.areas || [];
    await prisma.region.deleteMany({});
    const provinceRows = provinces.map((p, idx) => ({
        id: crypto_1.default.randomUUID(),
        code: String(p.code),
        name: String(p.name),
        level: 'PROVINCE',
        parentCode: null,
        sortOrder: idx,
        isActive: true,
    }));
    const cityRows = cities.map((c, idx) => ({
        id: crypto_1.default.randomUUID(),
        code: String(c.code),
        name: String(c.name),
        level: 'CITY',
        parentCode: String(c.provinceCode),
        sortOrder: idx,
        isActive: true,
    }));
    const districtRows = areas.map((a, idx) => ({
        id: crypto_1.default.randomUUID(),
        code: String(a.code),
        name: String(a.name),
        level: 'DISTRICT',
        parentCode: String(a.cityCode),
        sortOrder: idx,
        isActive: true,
    }));
    if (provinceRows.length) {
        await prisma.region.createMany({ data: provinceRows, skipDuplicates: true });
    }
    if (cityRows.length) {
        await prisma.region.createMany({ data: cityRows, skipDuplicates: true });
    }
    if (districtRows.length) {
        await prisma.region.createMany({ data: districtRows, skipDuplicates: true });
    }
}
async function main() {
    const hashedPassword = await bcrypt.hash('123456', 10);
    const roles = [
        { code: 'SUPER_ADMIN', name: 'Super Admin' },
        { code: 'OPERATOR', name: 'Operator' },
        { code: 'CONTENT_OPERATOR', name: 'Content Operator' },
        { code: 'ANALYST', name: 'Analyst' },
    ];
    for (const r of roles) {
        await prisma.systemRole.upsert({
            where: { code: r.code },
            update: { name: r.name },
            create: r,
        });
    }
    const role = await prisma.systemRole.findUnique({
        where: { code: 'SUPER_ADMIN' },
    });
    const existingAdmin = await prisma.adminUser.findUnique({
        where: { username: 'admin' },
    });
    let admin;
    if (existingAdmin) {
        admin = await prisma.adminUser.update({
            where: { id: existingAdmin.id },
            data: {
                role: client_1.AdminRole.SUPER_ADMIN,
                roleId: role?.id,
            },
            select: {
                id: true,
                username: true,
                email: true,
                name: true,
                role: true,
                permissions: true,
                createdAt: true,
            },
        });
    }
    else {
        admin = await prisma.adminUser.create({
            data: {
                username: 'admin',
                password: hashedPassword,
                name: 'Administrator',
                role: client_1.AdminRole.SUPER_ADMIN,
                roleId: role?.id,
            },
            select: {
                id: true,
                username: true,
                email: true,
                name: true,
                role: true,
                permissions: true,
                createdAt: true,
            },
        });
    }
    const sqlPath = path_1.default.resolve(__dirname, 'system_menus.sql');
    if (fs_1.default.existsSync(sqlPath)) {
        const sql = fs_1.default.readFileSync(sqlPath, 'utf8');
        const statements = sql
            .split(';')
            .map((s) => s.trim())
            .filter((s) => /^INSERT\s+INTO\s+/i.test(s));
        const rows = [];
        const norm = (t) => {
            if (!t)
                return null;
            const trimmed = t.trim();
            const u = trimmed.toUpperCase();
            if (u === 'NULL')
                return null;
            if (trimmed === "'t'" || u === 'TRUE')
                return true;
            if (trimmed === "'f'" || u === 'FALSE')
                return false;
            // 处理 NOW() 函数
            if (u === 'NOW()')
                return new Date();
            if (/^'\d{4}-\d{2}-\d{2}/.test(trimmed))
                return new Date(trimmed.slice(1, -1));
            if (/^-?\d+$/.test(trimmed))
                return parseInt(trimmed, 10);
            if (trimmed.startsWith("'") && trimmed.endsWith("'"))
                return trimmed.slice(1, -1);
            return trimmed;
        };
        for (const stmt of statements) {
            const m = stmt.match(/VALUES\s*\(([\s\S]*?)\)\s*$/i);
            if (!m)
                continue;
            const valuesStr = m[1];
            const tokens = [];
            let buf = '';
            let inStr = false;
            for (let i = 0; i < valuesStr.length; i++) {
                const ch = valuesStr[i];
                if (ch === "'" && valuesStr[i - 1] !== '\\') {
                    inStr = !inStr;
                    buf += ch;
                }
                else if (ch === ',' && !inStr) {
                    tokens.push(buf.trim());
                    buf = '';
                }
                else {
                    buf += ch;
                }
            }
            if (buf.trim())
                tokens.push(buf.trim());
            const [id, parentId, name, title, pathVal, icon, typeVal, sortOrder, isVisible, isEnabled, component, remark, createdAt, updatedAt,] = tokens.map(norm);
            rows.push({
                id: id,
                parentId: parentId ?? null,
                name: name,
                title: title,
                path: pathVal ?? null,
                icon: icon ?? null,
                type: String(typeVal),
                sortOrder: sortOrder ?? 0,
                isVisible: isVisible ?? true,
                isEnabled: isEnabled ?? true,
                component: component ?? null,
                remark: remark ?? null,
                createdAt: createdAt,
                updatedAt: updatedAt,
            });
        }
        const existing = await prisma.systemMenu.findMany({ select: { id: true } });
        const inserted = new Set(existing.map((m) => m.id));
        let progress = true;
        let attempts = 0;
        while (progress && attempts < rows.length + 5) {
            progress = false;
            attempts++;
            for (const row of rows) {
                if (inserted.has(row.id))
                    continue;
                if (!row.parentId || inserted.has(row.parentId)) {
                    await prisma.systemMenu.upsert({
                        where: { id: row.id },
                        update: {
                            parentId: row.parentId ?? null,
                            name: row.name,
                            title: row.title,
                            path: row.path ?? null,
                            icon: row.icon ?? null,
                            type: row.type,
                            sortOrder: row.sortOrder,
                            isVisible: row.isVisible,
                            isEnabled: row.isEnabled,
                            component: row.component ?? null,
                            remark: row.remark ?? null,
                        },
                        create: {
                            id: row.id,
                            parentId: row.parentId ?? null,
                            name: row.name,
                            title: row.title,
                            path: row.path ?? null,
                            icon: row.icon ?? null,
                            type: row.type,
                            sortOrder: row.sortOrder,
                            isVisible: row.isVisible,
                            isEnabled: row.isEnabled,
                            component: row.component ?? null,
                            remark: row.remark ?? null,
                            createdAt: row.createdAt instanceof Date ? row.createdAt : (row.createdAt ? new Date(row.createdAt) : new Date()),
                            updatedAt: row.updatedAt instanceof Date ? row.updatedAt : (row.updatedAt ? new Date(row.updatedAt) : new Date()),
                        },
                    });
                    inserted.add(row.id);
                    progress = true;
                }
            }
        }
    }
    const upsertPermission = async (p) => {
        const existed = await prisma.systemPermission.findUnique({
            where: { code: p.code },
        });
        if (existed) {
            return prisma.systemPermission.update({
                where: { id: existed.id },
                data: {
                    name: p.name,
                    type: p.type ?? client_1.PermissionType.READ,
                    menuId: p.menuId ?? null,
                },
            });
        }
        return prisma.systemPermission.create({
            data: {
                code: p.code,
                name: p.name,
                type: p.type ?? client_1.PermissionType.READ,
                menuId: p.menuId ?? null,
            },
        });
    };
    const perms = [
        { code: 'system:menu:create', name: '创建菜单', type: client_1.PermissionType.CREATE },
        { code: 'system:menu:update', name: '更新菜单', type: client_1.PermissionType.UPDATE },
        { code: 'system:menu:delete', name: '删除菜单', type: client_1.PermissionType.DELETE },
        { code: 'system:menu:read', name: '查看菜单', type: client_1.PermissionType.READ },
        { code: 'system:permission:create', name: '创建权限', type: client_1.PermissionType.CREATE },
        { code: 'system:permission:update', name: '更新权限', type: client_1.PermissionType.UPDATE },
        { code: 'system:permission:delete', name: '删除权限', type: client_1.PermissionType.DELETE },
        { code: 'system:permission:read', name: '查看权限', type: client_1.PermissionType.READ },
        { code: 'system:role:create', name: '创建角色', type: client_1.PermissionType.CREATE },
        { code: 'system:role:update', name: '更新角色', type: client_1.PermissionType.UPDATE },
        { code: 'system:role:delete', name: '删除角色', type: client_1.PermissionType.DELETE },
        { code: 'system:role:read', name: '查看角色', type: client_1.PermissionType.READ },
        { code: 'system:role:assign', name: '分配菜单权限', type: client_1.PermissionType.UPDATE },
        { code: 'system:admin:create', name: '创建管理员', type: client_1.PermissionType.CREATE },
        { code: 'system:admin:update', name: '更新管理员', type: client_1.PermissionType.UPDATE },
        { code: 'system:admin:delete', name: '删除管理员', type: client_1.PermissionType.DELETE },
        { code: 'system:admin:read', name: '查看管理员', type: client_1.PermissionType.READ },
        { code: 'system:log:read', name: '查看操作日志', type: client_1.PermissionType.READ },
        { code: 'content:post:audit', name: '帖子审核', type: client_1.PermissionType.AUDIT },
        { code: 'content:article:audit', name: '文章审核', type: client_1.PermissionType.AUDIT },
        { code: 'content:question:audit', name: '问答审核', type: client_1.PermissionType.AUDIT },
        { code: 'comments-list:read', name: '查看评论', type: client_1.PermissionType.READ },
        { code: 'comments-list:delete', name: '删除评论', type: client_1.PermissionType.DELETE },
        { code: 'members-list:blacklist', name: '黑名单管理', type: client_1.PermissionType.UPDATE },
        { code: 'members-list:audit', name: '会员复审', type: client_1.PermissionType.AUDIT },
        { code: 'email-notifications:read', name: '查看邮件通知', type: client_1.PermissionType.READ },
        { code: 'email-notifications:resend', name: '重发失败邮件', type: client_1.PermissionType.UPDATE },
        { code: 'email-notifications:template', name: '配置邮件模板', type: client_1.PermissionType.UPDATE },
    ];
    await Promise.all(perms.map((p) => upsertPermission(p)));
    if (role?.id) {
        await prisma.roleMenu.deleteMany({ where: { roleId: role.id } });
        await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
        const allMenus = await prisma.systemMenu.findMany({ select: { id: true } });
        const allPermissions = await prisma.systemPermission.findMany({
            select: { id: true },
        });
        if (allMenus.length > 0) {
            await prisma.roleMenu.createMany({
                data: allMenus.map((m) => ({ roleId: role.id, menuId: m.id })),
                skipDuplicates: true,
            });
        }
        if (allPermissions.length > 0) {
            await prisma.rolePermission.createMany({
                data: allPermissions.map((p) => ({
                    roleId: role.id,
                    permissionId: p.id,
                })),
                skipDuplicates: true,
            });
        }
    }
    await seedRegions();
    // 初始化默认邮件模板
    await seedEmailTemplates();
}
async function seedEmailTemplates() {
    console.log('初始化默认邮件模板...');
    const defaultMessage = `我们对该项目非常感兴趣，希望能够参与其中。我们具备相关的临床研究经验和专业能力，期待与您进一步沟通合作事宜。`;
    const projectApplicationContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: Arial, "Microsoft YaHei", sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
      border-radius: 8px 8px 0 0;
    }
    .content {
      background: #f9f9f9;
      padding: 30px;
      border-radius: 0 0 8px 8px;
    }
    .info-box {
      background: white;
      padding: 20px;
      margin: 20px 0;
      border-radius: 6px;
      border-left: 4px solid #667eea;
    }
    .info-item {
      margin: 10px 0;
    }
    .info-label {
      font-weight: bold;
      color: #666;
      display: inline-block;
      width: 100px;
    }
    .message-box {
      background: #fff3cd;
      border: 1px solid #ffc107;
      padding: 15px;
      border-radius: 6px;
      margin: 20px 0;
    }
    .footer {
      text-align: center;
      color: #999;
      font-size: 12px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #eee;
    }
    .button {
      display: inline-block;
      background: #667eea;
      color: white;
      padding: 12px 30px;
      text-decoration: none;
      border-radius: 6px;
      margin: 20px 0;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>项目参与申请</h1>
  </div>
  <div class="content">
    <p>尊敬的 <strong>{{projectContactName}}</strong>，</p>
    
    <p>您好！我们收到了一个关于项目 <strong>"{{projectTitle}}"</strong> 的参与申请，详情如下：</p>
    
    <div class="info-box">
      <h3 style="margin-top: 0; color: #667eea;">申请者信息</h3>
      <div class="info-item">
        <span class="info-label">姓名：</span>
        <span>{{applicantName}}</span>
      </div>
      <div class="info-item">
        <span class="info-label">邮箱：</span>
        <span>{{applicantEmail}}</span>
      </div>
      {{#if applicantPhone}}
      <div class="info-item">
        <span class="info-label">电话：</span>
        <span>{{applicantPhone}}</span>
      </div>
      {{/if}}
      {{#if applicantCompany}}
      <div class="info-item">
        <span class="info-label">机构：</span>
        <span>{{applicantCompany}}</span>
      </div>
      {{/if}}
    </div>
    
    <div class="message-box">
      <h3 style="margin-top: 0;">申请说明</h3>
      <p style="white-space: pre-wrap;">${defaultMessage}</p>
    </div>
    
    <p>请及时查看并回复申请者。您可以直接回复此邮件，邮件将自动转发给申请者。</p>
    
    <p style="text-align: center;">
      <a href="mailto:{{applicantEmail}}" class="button">回复申请者</a>
    </p>
    
    <div class="footer">
      <p>此邮件由医疗平台系统自动发送。</p>
      <p>发送方：平台官方邮箱 | 接收方：企业对接人 | 抄送：医疗机构对接人</p>
      <p>如有疑问，请联系平台管理员。</p>
    </div>
  </div>
</body>
</html>
    `.trim();
    const claimNotificationContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, "Microsoft YaHei", sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
    .info-box { background: white; padding: 20px; margin: 20px 0; border-radius: 6px; border-left: 4px solid #667eea; }
    .footer { text-align: center; color: #999; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; }
  </style>
</head>
<body>
  <div class="header">
    <h1>项目认领通知</h1>
  </div>
  <div class="content">
    <p>尊敬的 <strong>{{claimantName}}</strong>，</p>
    <p>您好！您的项目认领申请已收到，详情如下：</p>
    <div class="info-box">
      <h3 style="margin-top: 0; color: #667eea;">项目信息</h3>
      <p><strong>项目名称：</strong>{{projectTitle}}</p>
      <p><strong>认领状态：</strong>{{claimStatus}}</p>
      <p><strong>审核时间：</strong>{{auditTime}}</p>
    </div>
    <p>请及时查看并处理相关事宜。</p>
    <div class="footer">
      <p>此邮件由医疗平台系统自动发送。</p>
    </div>
  </div>
</body>
</html>
    `.trim();
    // 检查并创建项目参与申请模板
    const existingProjectTemplate = await prisma.emailTemplate.findFirst({
        where: {
            type: 'PROJECT_APPLICATION',
            isDefault: true,
        },
    });
    if (!existingProjectTemplate) {
        await prisma.emailTemplate.create({
            data: {
                name: '项目参与申请模板',
                type: 'PROJECT_APPLICATION',
                subject: '项目参与申请：{{projectTitle}}',
                content: projectApplicationContent,
                description: '项目参与申请的默认邮件模板',
                isDefault: true,
                variables: JSON.stringify([
                    { name: 'projectTitle', description: '项目标题' },
                    { name: 'projectContactName', description: '项目联系人姓名' },
                    { name: 'applicantName', description: '申请者姓名' },
                    { name: 'applicantEmail', description: '申请者邮箱' },
                    { name: 'applicantPhone', description: '申请者电话（可选）' },
                    { name: 'applicantCompany', description: '申请者机构（可选）' },
                ]),
            },
        });
        console.log('✓ 已创建项目参与申请模板');
    }
    // 检查并创建认领通知模板
    const existingClaimTemplate = await prisma.emailTemplate.findFirst({
        where: {
            type: 'CLAIM_NOTIFICATION',
            isDefault: true,
        },
    });
    if (!existingClaimTemplate) {
        await prisma.emailTemplate.create({
            data: {
                name: '认领通知邮件模板',
                type: 'CLAIM_NOTIFICATION',
                subject: '项目认领通知：{{projectTitle}}',
                content: claimNotificationContent,
                description: '项目认领通知的默认邮件模板',
                isDefault: true,
                variables: JSON.stringify([
                    { name: 'projectTitle', description: '项目标题' },
                    { name: 'claimantName', description: '认领人姓名' },
                    { name: 'claimStatus', description: '认领状态' },
                    { name: 'auditTime', description: '审核时间' },
                ]),
            },
        });
        console.log('✓ 已创建认领通知邮件模板');
    }
}
main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
//# sourceMappingURL=seed.js.map