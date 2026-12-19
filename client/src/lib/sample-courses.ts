// The student's courses this semester (sample data until the LMS sync exists).
import type { Assessment, Course, CourseWeek, Lecture, LectureLinks } from '#/types/study'

export const term = {
  name: 'Second semester',
  /** Monday of teaching week 1, as a Lagos day key. */
  startDay: '2026-11-16',
  weeks: 12,
}

/** XP and coins for ticking one lecture (or assessment) done. */
export const lectureReward = { xp: 20, coins: 2 }

/** Miva's usual assessment slots: after week 4 and after week 9. */
export const assessmentWeeks = [4, 9]

/** Default assessment for a slot: "Assessment 1" after week 4, "Assessment 2" after week 9. */
export const defaultAssessment = (week: number): Assessment | null => {
  const n = assessmentWeeks.indexOf(week)
  return n === -1 ? null : { title: `Assessment ${n + 1}`, url: null }
}

// Lectures are written as plain titles below; withMockLinks gives each one
// sample LMS links. Items written out in full keep their own links.
type RawWeek = Omit<CourseWeek, 'lectures'> & { lectures: Array<string | Lecture> }
type RawCourse = Omit<Course, 'weeks'> & { weeks: Array<RawWeek> }

const rawCourses: Array<RawCourse> = [
  {
    id: 'ait-110',
    code: 'MIVA-AIT 110',
    title: 'AI Tools and Workflow Orchestration',
    units: 2,
    kind: 'CORE',
    weeks: [
      { title: 'Meet the AI toolbox', lectures: ['What AI tools can and cannot do', 'A tour of today’s AI tools'] },
      { title: 'Prompting well', lectures: ['Prompting for reliable output', 'Structured prompts and examples'] },
      { title: 'Context and data', lectures: ['Working with files, data and context'] },
      { title: 'Automation basics', lectures: ['Automating repetitive tasks', 'Triggers and schedules'] },
      { title: 'Building workflows', lectures: ['Chaining tools into workflows', 'Passing data between steps', 'Handling errors in a chain'] },
      { title: 'Connecting services', lectures: ['APIs and webhooks', 'Authentication basics'] },
      { title: 'No-code orchestration', lectures: ['No-code orchestration platforms'] },
      { title: 'Checking quality', lectures: ['Evaluating AI output quality', 'Building a small test set'] },
      { title: 'Agents', lectures: ['Agents and tool use', 'When to use an agent'] },
      { title: 'Responsible AI', lectures: ['Security, privacy and ethics'] },
      { title: 'Running workflows in production', lectures: ['Monitoring and maintaining workflows', 'Logging and alerts'] },
      { title: 'Capstone project', lectures: ['Capstone: an end-to-end workflow'] },
    ],
  },
  {
    id: 'ait-106',
    code: 'MIVA-AIT 106',
    title: 'Computational Intelligence (Fuzzy Logic and Inference Systems)',
    units: 3,
    kind: 'CORE',
    weeks: [
      { title: 'What is computational intelligence?', lectures: ['Introduction to computational intelligence', 'CI vs classical AI'] },
      { title: 'From crisp to fuzzy sets', lectures: ['Crisp sets', 'Fuzzy sets'] },
      { title: 'Membership functions', lectures: ['Shapes of membership functions', 'Choosing a membership function'] },
      { title: 'Operations on fuzzy sets', lectures: ['Fuzzy set operations', 'Union, intersection and complement'] },
      { title: 'Fuzzy relations', lectures: ['Relations on fuzzy sets', 'Max-min composition', 'Max-product composition'] },
      { title: 'Linguistic variables', lectures: ['Words as variables', 'Hedges'] },
      { title: 'Fuzzy rules', lectures: ['Fuzzy if-then rules', 'Building a rule base'] },
      { title: 'Mamdani inference', lectures: ['Mamdani inference systems', 'Worked example: a fan controller'] },
      { title: 'Sugeno inference', lectures: ['Sugeno inference systems'] },
      { title: 'Defuzzification', lectures: ['Defuzzification methods', 'Centroid vs mean of maxima'] },
      { title: 'Neuro-fuzzy systems', lectures: ['Combining neural nets and fuzzy logic', 'ANFIS'] },
      { title: 'Fuzzy logic in practice', lectures: ['Applications and case studies'] },
    ],
  },
  {
    id: 'ait-108',
    code: 'MIVA-AIT 108',
    title: 'Computing Hardware Foundations for Artificial Intelligence',
    units: 3,
    kind: 'CORE',
    weeks: [
      { title: 'Inside a computer', lectures: ['How computers execute instructions'] },
      { title: 'Representing data', lectures: ['Number systems', 'Data representation'] },
      { title: 'Digital logic', lectures: ['Logic gates', 'Combinational circuits'] },
      { title: 'The processor', lectures: ['CPU architecture', 'The fetch-decode-execute cycle'] },
      { title: 'Memory', lectures: ['Memory hierarchy and caches', 'Cache mapping'] },
      { title: 'Storage and input/output', lectures: ['Storage and I/O'] },
      { title: 'Parallel computing', lectures: ['Parallelism and multicore', 'Amdahl’s law'] },
      { title: 'GPUs', lectures: ['GPUs and why AI needs them', 'GPU memory and throughput'] },
      { title: 'AI accelerators', lectures: ['TPUs and AI accelerators'] },
      { title: 'AI at the edge', lectures: ['Edge and embedded AI hardware', 'Quantisation on device'] },
      { title: 'Energy and efficiency', lectures: ['Power, heat and efficiency'] },
      { title: 'Hardware for AI projects', lectures: ['Choosing hardware for an AI workload', 'Cost and benchmarks'] },
    ],
  },
  {
    id: 'mth-102',
    code: 'MTH 102',
    title: 'Elementary Mathematics (Calculus) II',
    units: 2,
    kind: 'CORE',
    weeks: [
      { title: 'Limits', lectures: ['Functions and limits review', 'Limit laws'] },
      { title: 'Continuity', lectures: ['Continuous functions', 'Types of discontinuity'] },
      { title: 'Introducing the derivative', lectures: ['The derivative from first principles'] },
      { title: 'Differentiation rules', lectures: ['Rules of differentiation', 'Product and quotient rules'] },
      { title: 'More differentiation', lectures: ['Chain rule', 'Implicit differentiation', 'Higher derivatives'] },
      { title: 'Using derivatives', lectures: ['Applications of derivatives', 'Rates of change'] },
      { title: 'Optimisation', lectures: ['Maxima and minima', 'Curve sketching'] },
      { title: 'Antiderivatives', lectures: ['Finding antiderivatives'] },
      { title: 'Definite integrals', lectures: ['Riemann sums', 'The fundamental theorem of calculus'] },
      { title: 'Substitution', lectures: ['Integration by substitution'] },
      { title: 'Integration techniques', lectures: ['Integration by parts', 'Partial fractions'] },
      { title: 'Applications of integration', lectures: ['Areas between curves', 'Volumes of revolution'] },
    ],
  },
  {
    id: 'phy-102',
    code: 'PHY 102',
    title: 'General Physics II',
    units: 2,
    kind: 'CORE',
    weeks: [
      { title: 'Electric charge and force', lectures: ['Electric charge', 'Coulomb’s law'] },
      { title: 'Electric fields', lectures: ['Electric field strength', 'Field lines and dipoles'] },
      { title: 'Gauss’s law', lectures: ['Electric flux and Gauss’s law'] },
      { title: 'Electric potential', lectures: ['Potential and potential energy', 'Equipotential surfaces'] },
      { title: 'Capacitors', lectures: ['Capacitance', 'Dielectrics'] },
      { title: 'Current and resistance', lectures: ['Electric current', 'Ohm’s law and resistivity'] },
      { title: 'DC circuits', lectures: ['Direct-current circuits', 'Kirchhoff’s rules', 'RC circuits'] },
      { title: 'Magnetism', lectures: ['Magnetic fields', 'Force on a moving charge'] },
      { title: 'Magnetic fields from currents', lectures: ['Sources of magnetic fields', 'Ampère’s law'] },
      { title: 'Induction', lectures: ['Electromagnetic induction', 'Faraday’s and Lenz’s laws'] },
      { title: 'AC circuits', lectures: ['Alternating current'] },
      { title: 'Electromagnetic waves', lectures: ['How EM waves travel', 'The electromagnetic spectrum'] },
    ],
  },
  {
    id: 'phy-108',
    code: 'PHY 108',
    title: 'General Physics Practical II',
    units: 1,
    kind: 'CORE',
    weeks: [
      { title: 'Getting started in the lab', lectures: ['Lab safety', 'Measurement errors'] },
      {
        title: 'Ohm’s law experiment',
        lectures: [
          {
            title: 'Experiment to Verify Ohm’s Law',
            kind: 'video_lecture',
            url: 'https://lms.miva.university/mod/page/view.php?id=20701',
            pdf_url: 'https://lms.miva.university/mod/page/view.php?id=20702',
            pdf_file_url: '/pdf/sample-lecture.pdf',
          },
          {
            title: 'Introduction to Thermistors',
            kind: 'interactive_learning',
            url: 'https://lms.miva.university/mod/url/view.php?id=52712',
            pdf_url: null,
          },
        ],
      },
      { title: 'Resistor networks', lectures: ['Resistors in series and parallel'] },
      { title: 'Bridge circuits I', lectures: ['Wheatstone bridge'] },
      { title: 'Bridge circuits II', lectures: ['Meter bridge'] },
      { title: 'Potentiometer experiment', lectures: ['Potentiometer'] },
      { title: 'Capacitor experiments', lectures: ['Charging a capacitor', 'Discharging a capacitor'] },
      { title: 'Magnetic fields', lectures: ['Magnetic field of a coil'] },
      { title: 'Induction experiment', lectures: ['Electromagnetic induction'] },
      { title: 'Optics I: prisms', lectures: ['Refraction through a prism'] },
      { title: 'Optics II: lenses', lectures: ['Focal length of lenses'] },
      { title: 'Reporting results', lectures: ['Writing a lab report'] },
    ],
  },
  {
    id: 'cos-102',
    code: 'COS 102',
    title: 'Introduction to Problem-Solving',
    units: 3,
    kind: 'CORE',
    weeks: [
      { title: 'Understanding problems', lectures: ['What is a problem?', 'Understanding the problem'] },
      { title: 'Strategies', lectures: ['Problem-solving strategies', 'Working backwards'] },
      { title: 'Algorithms', lectures: ['Algorithms and their properties'] },
      { title: 'Flowcharts', lectures: ['Drawing flowcharts', 'Flowchart symbols'] },
      { title: 'Pseudocode', lectures: ['Pseudocode basics', 'Writing clear pseudocode'] },
      { title: 'Making decisions', lectures: ['Decision structures', 'Nested decisions'] },
      { title: 'Repetition', lectures: ['Loops and repetition', 'Counting and sentinel loops'] },
      { title: 'Decomposition', lectures: ['Breaking problems down'] },
      { title: 'Searching', lectures: ['Linear search', 'Binary search'] },
      { title: 'Sorting', lectures: ['Bubble sort', 'Selection sort', 'Insertion sort'] },
      { title: 'Testing and debugging', lectures: ['Finding bugs', 'Trace tables'] },
      { title: 'Writing the program', lectures: ['From pseudocode to a program'] },
    ],
  },
  {
    id: 'gst-112',
    code: 'GST 112',
    title: 'Nigerian Peoples and Culture',
    units: 2,
    kind: 'CORE',
    weeks: [
      { title: 'What is culture?', lectures: [] },
      { title: 'Early Nigeria', lectures: ['Peoples of Nigeria before 1800', 'Early states and empires'] },
      { title: 'Ethnic groups', lectures: ['Major ethnic groups', 'Minority groups'] },
      { title: 'Traditional government', lectures: [] },
      { title: 'Religion', lectures: ['Religion and belief systems', 'Traditional religion'] },
      { title: 'Arts and festivals', lectures: [] },
      { title: 'The colonial era', lectures: ['Colonialism and its effects', 'Indirect rule'] },
      { title: 'Road to independence', lectures: [] },
      { title: 'Federalism', lectures: [] },
      { title: 'Unity and integration', lectures: [] },
      { title: 'Society and values', lectures: [] },
      { title: 'Nigeria today', lectures: [] },
    ],
  },
]

const LMS = 'https://lms.miva.university/mod'
const SAMPLE_PDF = '/pdf/sample-lecture.pdf'

/** Sample links: every item has its LMS page; most have an LMS PDF; half have the PDF file. */
const mockLinks = (n: number): LectureLinks & { kind: Lecture['kind'] } => ({
  kind: n % 5 === 3 ? 'interactive_learning' : 'video_lecture',
  url: `${LMS}/page/view.php?id=${30_000 + n * 2}`,
  pdf_url: n % 3 === 2 ? null : `${LMS}/page/view.php?id=${30_001 + n * 2}`,
  pdf_file_url: n % 2 === 0 ? SAMPLE_PDF : null,
})

let linkCounter = 0
const withMockLinks = (course: RawCourse): Course => ({
  ...course,
  weeks: course.weeks.map((week, i) => {
    const slot = defaultAssessment(i + 1)
    const assessment = slot ? { ...slot, url: `${LMS}/quiz/view.php?id=${41_000 + (linkCounter += 1)}` } : null
    const lectures = week.lectures.map((lecture) =>
      typeof lecture === 'string' ? { title: lecture, ...mockLinks((linkCounter += 1)) } : lecture,
    )
    return lectures.length > 0
      ? { ...week, lectures, assessment }
      : { ...week, ...mockLinks((linkCounter += 1)), lectures, assessment }
  }),
})

export const courses: Array<Course> = rawCourses.map(withMockLinks)

/** Key for one lecture in the done map: week 5, lecture 2 -> "5.2". */
export const lectureKey = (week: number, lecture: number) => `${week}.${lecture}`

/** Key for the assessment after a week in the done map: week 4 -> "4.test". */
export const assessmentKey = (week: number) => `${week}.test`

/**
 * Weeks fully done when the sample session starts, per course. Most are up to
 * date; two are behind so the "behind" states show.
 */
export const seedDoneThrough: Record<string, number> = {
  'ait-110': 5,
  'ait-106': 4,
  'ait-108': 4,
  'mth-102': 5,
  'phy-102': 3,
  'phy-108': 2,
  'cos-102': 5,
  'gst-112': 4,
}

/** Lectures of the current week already ticked, so a part-done week shows. */
export const seedPartial: Record<string, Array<number>> = {
  'ait-106': [1],
  'phy-102': [1],
}
