import { formatDay, formatTime, greeting } from '#/lib/date'
import { me } from '#/lib/sample-data'
import { useNow } from '#/hooks/useNow'
import { useTerm } from '#/hooks/useTerm'
import { DesktopHeader } from '#/components/layout/DesktopHeader'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { HeaderActions } from '#/components/layout/HeaderActions'
import { CoursesGlanceCard } from './CoursesGlanceCard'
import { RankLine } from './RankLine'
import { StudyCalendar } from './StudyCalendar'
import { ThisWeekCard } from './ThisWeekCard'

export const HomeDesktop = () => {
  const now = useNow()
  const term = useTerm()
  return (
    <DesktopPage>
      <DesktopHeader
        eyebrow={`${formatDay(now)} · ${formatTime(now)}`}
        title={`${greeting(now)}, ${me.firstName}`}
        actions={<HeaderActions />}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <ThisWeekCard term={term} />
        <div className="flex flex-col gap-4">
          <StudyCalendar
            today={term.today}
            currentWeek={term.currentWeek}
            activeDays={term.activeDays}
            streak={term.streak}
          />
          <RankLine />
          <CoursesGlanceCard summaries={term.summaries} currentWeek={term.currentWeek} />
        </div>
      </div>
    </DesktopPage>
  )
}
