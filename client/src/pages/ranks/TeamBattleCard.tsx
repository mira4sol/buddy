import { teamBattle } from '#/lib/sample-data'
import { formatNumber } from '#/lib/date'
import { Card } from '#/components/ui/Card'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { Tag } from '#/components/ui/Tag'

export const TeamBattleCard = () => (
  <Card className="p-5">
    <div className="flex items-baseline justify-between">
      <h2 className="text-[17px] font-semibold">Team vs team</h2>
      <span className="text-[11px] text-ink-2">{teamBattle.ends}</span>
    </div>
    <ul className="mt-3 flex flex-col gap-3">
      {teamBattle.teams.map((t) => (
        <li key={t.name} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[12px] font-semibold">
            <span className="flex items-center gap-1.5">
              {t.name}
              {t.yours ? <Tag tone="ink">Yours</Tag> : null}
            </span>
            <span>{formatNumber(t.xp)} XP</span>
          </div>
          <ProgressBar
            pct={t.xp / teamBattle.goalXp}
            height={7}
            fillClassName={t.yours ? 'bg-hl ring-1 ring-inset ring-ink' : 'bg-ink'}
            label={t.name}
          />
        </li>
      ))}
    </ul>
    <p className="mt-3 text-[11px] text-ink-2">{teamBattle.prize}</p>
  </Card>
)
