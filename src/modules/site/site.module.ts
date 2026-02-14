import { Module } from '@nestjs/common';
import { SiteService } from './site.service';
import { SiteAboutPageController } from './site-about-page.controller';
import { SiteContactPageController } from './site-contact-page.controller';
import { SiteFooterPageController } from './site-footer-page.controller';
import { SiteHomePageController } from './site-home-page.controller';
import { SiteMetaPageController } from './site-meta-page.controller';
import { SiteServicePageController } from './site-service-page.controller';
import { SiteTermsPageController } from './site-terms-page.controller';
import { SitePrivacyPageController } from './site-privacy-page.controller';
import { SiteProjectPageController } from './site-project-page.controller';
import { SiteAdminController } from './site-admin.controller';

@Module({
  controllers: [
    SiteAboutPageController,
    SiteContactPageController,
    SiteFooterPageController,
    SiteHomePageController,
    SiteMetaPageController,
    SiteServicePageController,
    SiteTermsPageController,
    SitePrivacyPageController,
    SiteProjectPageController,
    SiteAdminController,
  ],
  providers: [SiteService],
  exports: [SiteService],
})
export class SiteModule {}
