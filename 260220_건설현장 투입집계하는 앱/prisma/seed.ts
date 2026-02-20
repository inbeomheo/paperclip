import 'dotenv/config'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '../lib/generated/prisma/client'

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const tradeTypes = [
  '토공', '철근', '형틀(거푸집)', '콘크리트', '철골', '조적', '미장', '방수',
  '타일', '도장', '창호(유리)', '지붕', '금속', '배관(설비)', '전기', '통신',
  '소방', '승강기', '조경', '포장', '가시설', '토목', '기타',
]

const workerTypes = [
  '보통인부', '특별인부', '기능공', '기술자', '현장대리인', '안전관리자', '기타',
]

async function main() {
  for (let i = 0; i < tradeTypes.length; i++) {
    await prisma.tradeType.upsert({
      where: { name: tradeTypes[i] },
      update: { sortOrder: i },
      create: { name: tradeTypes[i], sortOrder: i },
    })
  }

  for (let i = 0; i < workerTypes.length; i++) {
    await prisma.workerType.upsert({
      where: { name: workerTypes[i] },
      update: { sortOrder: i },
      create: { name: workerTypes[i], sortOrder: i },
    })
  }

  console.log('시드 완료: TradeType', tradeTypes.length, '건, WorkerType', workerTypes.length, '건')
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => { console.error(e); prisma.$disconnect(); process.exit(1) })
