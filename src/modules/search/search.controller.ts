import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiQuery } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { GlobalSearchDto } from './dto/global-search.dto';

@ApiTags('全局搜索')
@Controller('/web/search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get('/global')
  @ApiOperation({
    summary: '[Website] 全局搜索',
    description: '搜索机构、文章和问题，返回匹配的结果',
  })
  @ApiQuery({ name: 'keyword', description: '搜索关键词', required: true })
  @ApiQuery({
    name: 'limit',
    description: '返回数量限制',
    required: false,
    type: Number,
  })
  async globalSearch(@Query() dto: GlobalSearchDto) {
    return this.searchService.globalSearch(dto);
  }
}

