// Label positions on campus.jpg, as % of the map card, so they stay on their
// buildings at any card width. `to` is where the label leads.
export type MapSpot = {
  id: string
  name: string
  sub: string
  tone: 'hl' | 'ink'
  left: string
  top: string
  to: '/library' | '/school'
}

export const desktopSpots: Array<MapSpot> = [
  { id: 'library', name: 'Main Library', sub: '38 reading', tone: 'hl', left: '20.2%', top: '15.9%', to: '/library' },
  { id: 'computing', name: 'School of Computing', sub: 'your school', tone: 'ink', left: '5%', top: '32%', to: '/school' },
  { id: 'health', name: 'Allied Health Sciences', sub: '58 here', tone: 'hl', left: '60.2%', top: '25%', to: '/school' },
  { id: 'management', name: 'Management and Social Sciences', sub: '96 here', tone: 'hl', left: '51.1%', top: '49%', to: '/school' },
  { id: 'gate', name: 'Main gate', sub: 'start here', tone: 'hl', left: '32.2%', top: '86%', to: '/school' },
]

export const mobileSpots: Array<MapSpot> = [
  { id: 'library', name: 'Main Library', sub: '38 reading', tone: 'hl', left: '19.8%', top: '52px', to: '/library' },
  { id: 'computing', name: 'Computing', sub: 'your school', tone: 'ink', left: '16px', top: '92px', to: '/school' },
  { id: 'gate', name: 'Main gate', sub: 'start here', tone: 'hl', left: '34%', top: 'calc(100% - 40px)', to: '/school' },
]
