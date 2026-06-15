import { Controller, Get, Query, Param } from '@nestjs/common';
import { StocksService } from './stocks.service';

@Controller('stocks')
export class StocksController {
  constructor(private readonly stocksService: StocksService) {}

  @Get()
  findAll() {
    return this.stocksService.findAll();
  }

  @Get('search')
  search(@Query('q') q: string) {
    return this.stocksService.search(q || '');
  }

  @Get('category/:cat')
  findByCategory(@Param('cat') cat: string) {
    return this.stocksService.findByCategory(cat);
  }

  @Get(':ticker')
  findOne(@Param('ticker') ticker: string) {
    return this.stocksService.findOne(ticker);
  }
}
