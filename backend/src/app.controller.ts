import { Controller, Get } from '@nestjs/common';

import { Public } from './common/decorators/public.decorator';

@Controller()
export class AppController {
  /** Unauthenticated liveness probe — handy for checking the emulator can reach the host. */
  @Public()
  @Get('health')
  health() {
    return {
      data: { status: 'ok', uptime: Math.round(process.uptime()) },
      message: 'API is running',
    };
  }
}
