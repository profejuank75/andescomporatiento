import {
  CourseId,
  CourseInfo,
  EvaluationSheet,
  ScoreValue,
  SkillDefinition,
  Student,
  Teacher,
} from '../types';
import { IMPORTED_DRIVE_SHEETS } from './importedDriveSheets';

export const SCHOOL_YEARS = ['2026 - 2027', '2025 - 2026'];

export const TRIMESTERS = [
  'Primer Trimestre',
  'Segundo Trimestre',
  'Tercer Trimestre',
] as const;

export const COURSES: CourseInfo[] = [
  { id: '1ro-egb', label: '1ro EGB', fullName: 'Primer Grado de Educación General Básica', nivel: 'EGB Elemental', paralelo: 'A' },
  { id: '3ro-egb', label: '3ro EGB', fullName: 'Tercer Grado de Educación General Básica', nivel: 'EGB Elemental', paralelo: 'A' },
  { id: '4to-egb', label: '4to EGB', fullName: 'Cuarto Grado de Educación General Básica', nivel: 'EGB Elemental', paralelo: 'A' },
  { id: '5to-egb', label: '5to EGB', fullName: 'Quinto Grado de Educación General Básica', nivel: 'EGB Media', paralelo: 'A' },
  { id: '6to-egb', label: '6to EGB', fullName: 'Sexto Grado de Educación General Básica', nivel: 'EGB Media', paralelo: 'A' },
  { id: '7mo-egb', label: '7mo EGB', fullName: 'Séptimo Grado de Educación General Básica', nivel: 'EGB Media', paralelo: 'A' },
  { id: '8vo-egb', label: '8vo EGB', fullName: 'Octavo Grado de Educación General Básica', nivel: 'EGB Superior', paralelo: 'A' },
  { id: '9no-egb', label: '9no EGB', fullName: 'Noveno Grado de Educación General Básica', nivel: 'EGB Superior', paralelo: 'A' },
  { id: '10mo-egb', label: '10mo EGB', fullName: 'Décimo Grado de Educación General Básica', nivel: 'EGB Superior', paralelo: 'A' },
  { id: '1ro-bgu', label: '1ro BGU', fullName: 'Primer Curso de Bachillerato General Unificado', nivel: 'Bachillerato (BGU)', paralelo: 'A' },
  { id: '2do-bgu', label: '2do BGU', fullName: 'Segundo Curso de Bachillerato General Unificado', nivel: 'Bachillerato (BGU)', paralelo: 'A' },
  { id: '3ro-bgu', label: '3ro BGU', fullName: 'Tercer Curso de Bachillerato General Unificado', nivel: 'Bachillerato (BGU)', paralelo: 'A' },
];

export const SKILLS: SkillDefinition[] = [
  {
    id: 'autoconocimiento',
    category: 'Cognitivas',
    name: 'Autoconocimiento',
    shortName: 'Autoconoc.',
    objective: 'Reflexiona sobre sus propias experiencias, valores y creencias.',
  },
  {
    id: 'pensamiento_critico',
    category: 'Cognitivas',
    name: 'Pensamiento Crítico',
    shortName: 'Pens. Crítico',
    objective: 'Genera soluciones creativas a problemas sencillos valiéndose de información.',
  },
  {
    id: 'manejo_problemas',
    category: 'Cognitivas',
    name: 'Manejo de Problemas y Conflictos',
    shortName: 'Man. Problemas',
    objective: 'Identifica las causas y consecuencias de problemas cotidianos y propone soluciones creativas y viables.',
  },
  {
    id: 'toma_decisiones',
    category: 'Cognitivas',
    name: 'Toma de Decisiones',
    shortName: 'Decisiones',
    objective: 'Analiza opciones e identifica sus responsabilidades al elegirlas.',
  },
  {
    id: 'trabajo_equipo',
    category: 'Sociales',
    name: 'Trabajo en Equipo',
    shortName: 'Trab. Equipo',
    objective: 'Colabora de manera efectiva con otros, respetando y valorando la diversidad de opiniones para el logro de metas comunes.',
  },
  {
    id: 'empatia',
    category: 'Sociales',
    name: 'Empatía',
    shortName: 'Empatía',
    objective: 'Muestra una actitud de escucha activa y busca formas de apoyar y comprender a las demás personas, poniéndose en el lugar de los demás.',
  },
  {
    id: 'manejo_conflictos',
    category: 'Sociales',
    name: 'Manejo de Conflictos',
    shortName: 'Man. Conflictos',
    objective: 'Comunica efectivamente en situaciones de conflicto y busca soluciones creativas para resolver desacuerdos.',
  },
  {
    id: 'comunicacion_asertiva',
    category: 'Sociales',
    name: 'Comunicación Afectiva / Asertiva',
    shortName: 'Com. Asertiva',
    objective: 'Escucha activamente, expresa opiniones de manera respetuosa y adapta el lenguaje a diferentes contextos y audiencias.',
  },
  {
    id: 'manejo_emociones',
    category: 'Emocionales',
    name: 'Manejo de Emociones y Sentimientos',
    shortName: 'Man. Emociones',
    objective: 'Comprende las causas y efectos de las emociones y muestra habilidades básicas de gestión.',
  },
];

export const SCALE_CRITERIA: Array<{
  valor: ScoreValue;
  indicador: 'N' | 'O' | 'F' | 'S';
  label: 'NUNCA' | 'OCASIONALMENTE' | 'FRECUENTEMENTE' | 'SIEMPRE';
  criterio: string;
}> = [
  {
    valor: 1,
    indicador: 'N',
    label: 'NUNCA',
    criterio: 'Cuando un criterio evaluado no ocurre en ninguna ocasión.',
  },
  {
    valor: 2,
    indicador: 'O',
    label: 'OCASIONALMENTE',
    criterio: 'Cuando un criterio evaluado ocurre en pocas ocasiones.',
  },
  {
    valor: 3,
    indicador: 'F',
    label: 'FRECUENTEMENTE',
    criterio: 'Cuando un criterio evaluado ocurre en casi todas las ocasiones; es decir, ocurre con regularidad.',
  },
  {
    valor: 4,
    indicador: 'S',
    label: 'SIEMPRE',
    criterio: 'Cuando un criterio evaluado ocurre en todas las ocasiones.',
  },
];

export const MINEDEC_2026_NORMATIVA = {
  acuerdo: 'Acuerdo Ministerial Nro. MINEDEC-MINEDEC-2026-00082-A',
  fechaEmision: '4 de octubre de 2026 (Registro Oficial Nro. 394 · 21 de octubre de 2026)',
  deroga: 'Sustituye y deroga al Acuerdo Ministerial MINEDUC-MINEDUC-2024-00031-A',
  vigencia: 'Régimen Sierra-Amazonía vigente desde el año lectivo 2026–2027',
  estandares: [
    'D2.C2.GE13 · Estándar de Gestión Escolar: Consejería estudiantil y acompañamiento integral',
    'D2.C2.DI16 · Estándar de Desempeño Directivo: Seguimiento socioemocional y convivencia',
    'D2.C2.DO12 · Estándar de Desempeño Docente: Registro formativo de habilidades para la vida',
  ],
  pilares: [
    {
      titulo: 'Enfoque Cualitativo y Formativo',
      detalle:
        'El comportamiento estudiantil se describe cualitativamente a partir de la observación sistemática de 9 habilidades socioemocionales (Cognitivas, Sociales y Emocionales), dejando atrás el enfoque punitivo.',
    },
    {
      titulo: 'Independencia de la Promoción Académica',
      detalle:
        'La valoración del comportamiento nunca reduce promedios de asignaturas ni impide la promoción de grado o curso; orienta el acompañamiento pedagógico y familiar.',
    },
    {
      titulo: 'Escala de Frecuencia 1–4 a Indicador Cualitativo',
      detalle:
        'El docente registra la frecuencia observada del 1 al 4 y la plataforma calcula automáticamente el indicador (N, O, F, S), el promedio por habilidad y su equivalencia cualitativa institucional.',
    },
    {
      titulo: 'Articulación con Tutoría y DECE',
      detalle:
        'Los consolidados permiten a Tutores, Coordinación Académica, Secretaría y Rectorado detectar alertas tempranas y activar acompañamiento psicosocial oportuno.',
    },
  ],
};

// Normalized from carga_horaria_6de86b63.csv (Año Lectivo 2026 - 2027 · 18 docentes)
export const INITIAL_TEACHERS: Teacher[] = [
  {
    id: 'doc-1',
    apellidosNombres: 'AGUIAR SALAZAR LUIS SEBASTIAN',
    cedula: '0604954420',
    telefono: '0998653745',
    correo: 'luis.aguiar@andescollege.edu.ec',
    defaultRole: 'docente',
    assignments: [
      { courseId: '1ro-egb', paralelo: 'A', subject: 'Inglés', weeklyHours: 4 },
      { courseId: '4to-egb', paralelo: 'A', subject: 'Acompañamiento Integral en el Aula', weeklyHours: 1 },
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Inglés', weeklyHours: 5 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Inglés', weeklyHours: 5 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Inglés', weeklyHours: 6 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Filosofía', weeklyHours: 2 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Inglés', weeklyHours: 5 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Filosofía', weeklyHours: 2 },
    ],
  },
  {
    id: 'doc-2',
    apellidosNombres: 'ANDRADE GUEVARA BETTY JAQUELINE',
    cedula: '1802019750',
    telefono: '0998076723',
    correo: 'betty.andrade@andescollege.edu.ec',
    defaultRole: 'docente',
    assignments: [
      { courseId: '4to-egb', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 7 },
      { courseId: '4to-egb', paralelo: 'A', subject: 'Animación a la Lectura', weeklyHours: 0 },
      { courseId: '5to-egb', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 6 },
      { courseId: '5to-egb', paralelo: 'A', subject: 'Animación a la Lectura', weeklyHours: 1 },
      { courseId: '6to-egb', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 7 },
      { courseId: '6to-egb', paralelo: 'A', subject: 'Animación a la Lectura', weeklyHours: 1 },
      { courseId: '6to-egb', paralelo: 'A', subject: 'Acompañamiento Integral en el Aula', weeklyHours: 1 },
      { courseId: '7mo-egb', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 6 },
      { courseId: '7mo-egb', paralelo: 'A', subject: 'Animación a la Lectura', weeklyHours: 1 },
    ],
  },
  {
    id: 'doc-3',
    apellidosNombres: 'ANDRADE GUEVARA EDISON GEOVANNY',
    cedula: '1802091817',
    telefono: '0961312989',
    correo: 'edison.andrade@andescollege.edu.ec',
    defaultRole: 'rectorado',
    assignments: [
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Física', weeklyHours: 4 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Física', weeklyHours: 4 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Física', weeklyHours: 5 },
    ],
  },
  {
    id: 'doc-4',
    apellidosNombres: 'ARMIJOS LAYEDRA PAOLA ESTHEFANIA',
    cedula: '0604954214',
    telefono: '0959740251',
    correo: 'paola.armijos@andescollege.edu.ec',
    defaultRole: 'docente',
    assignments: [
      { courseId: '3ro-egb', paralelo: 'A', subject: 'Inglés', weeklyHours: 0 },
    ],
  },
  {
    id: 'doc-5',
    apellidosNombres: 'BASTIDAS PORRAS DORIS BELÉN',
    cedula: '0502971708',
    telefono: '0992663829',
    correo: 'doris.bastidas@andescollege.edu.ec',
    defaultRole: 'tutor',
    tutorCourseId: '3ro-egb',
    assignments: [
      { courseId: '3ro-egb', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 6 },
      { courseId: '3ro-egb', paralelo: 'A', subject: 'Matemática', weeklyHours: 6 },
      { courseId: '3ro-egb', paralelo: 'A', subject: 'Estudios Sociales', weeklyHours: 5 },
      { courseId: '3ro-egb', paralelo: 'A', subject: 'Ciencias Naturales', weeklyHours: 5 },
      { courseId: '3ro-egb', paralelo: 'A', subject: 'Educación Cultural y Artística', weeklyHours: 2 },
      { courseId: '3ro-egb', paralelo: 'A', subject: 'Animación a la Lectura', weeklyHours: 1 },
      { courseId: '3ro-egb', paralelo: 'A', subject: 'Acompañamiento Integral en el Aula', weeklyHours: 1 },
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Animación a la Lectura', weeklyHours: 1 },
    ],
  },
  {
    id: 'doc-6',
    apellidosNombres: 'BONIFAZ SAMANIEGO JÉSSICA DEL ROCÍO',
    cedula: '0604018697',
    telefono: '0979272693',
    correo: 'jessica.bonifaz@andescollege.edu.ec',
    defaultRole: 'tutor',
    tutorCourseId: '7mo-egb',
    assignments: [
      { courseId: '4to-egb', paralelo: 'A', subject: 'Estudios Sociales', weeklyHours: 5 },
      { courseId: '5to-egb', paralelo: 'A', subject: 'Estudios Sociales', weeklyHours: 5 },
      { courseId: '6to-egb', paralelo: 'A', subject: 'Estudios Sociales', weeklyHours: 5 },
      { courseId: '7mo-egb', paralelo: 'A', subject: 'Estudios Sociales', weeklyHours: 5 },
      { courseId: '7mo-egb', paralelo: 'A', subject: 'Acompañamiento Integral en el Aula', weeklyHours: 1 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Animación a la Lectura', weeklyHours: 1 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Animación a la Lectura', weeklyHours: 1 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Historia', weeklyHours: 2 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Educación para la Ciudadanía', weeklyHours: 3 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Educación para la Ciudadanía', weeklyHours: 2 },
    ],
  },
  {
    id: 'doc-7',
    apellidosNombres: 'CALVA ODERICO DÉBORA FIORELA',
    cedula: '0603907452',
    telefono: '0982370939',
    correo: 'debora.calva@andescollege.edu.ec',
    defaultRole: 'tutor',
    tutorCourseId: '3ro-bgu',
    assignments: [
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Ciencias Naturales', weeklyHours: 6 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Ciencias Naturales', weeklyHours: 6 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Ciencias Naturales', weeklyHours: 6 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Química', weeklyHours: 4 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Química', weeklyHours: 4 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Química', weeklyHours: 5 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Acompañamiento Integral en el Aula', weeklyHours: 1 },
    ],
  },
  {
    id: 'doc-8',
    apellidosNombres: 'COBOS SANAGUANO MAYRA ISABEL',
    cedula: '0603152687',
    telefono: '0960941203',
    correo: 'mayra.cobos@andescollege.edu.ec',
    defaultRole: 'docente',
    assignments: [
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Estudios Sociales', weeklyHours: 0 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Estudios Sociales', weeklyHours: 0 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Estudios Sociales', weeklyHours: 0 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Emprendimiento y Gestión', weeklyHours: 0 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Historia', weeklyHours: 0 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Emprendimiento y Gestión', weeklyHours: 0 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Historia', weeklyHours: 0 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Emprendimiento y Gestión', weeklyHours: 0 },
    ],
  },
  {
    id: 'doc-9',
    apellidosNombres: 'COLCHA GUACHAMÍN ERICK ESTEBAN',
    cedula: '1600606584',
    telefono: '0960573020',
    correo: 'erick.colcha@andescollege.edu.ec',
    defaultRole: 'tutor',
    tutorCourseId: '1ro-bgu',
    assignments: [
      { courseId: '4to-egb', paralelo: 'A', subject: 'Inglés', weeklyHours: 5 },
      { courseId: '5to-egb', paralelo: 'A', subject: 'Inglés', weeklyHours: 5 },
      { courseId: '6to-egb', paralelo: 'A', subject: 'Inglés', weeklyHours: 5 },
      { courseId: '7mo-egb', paralelo: 'A', subject: 'Inglés', weeklyHours: 5 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Acompañamiento Integral en el Aula', weeklyHours: 1 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Inglés', weeklyHours: 5 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Inglés', weeklyHours: 5 },
    ],
  },
  {
    id: 'doc-10',
    apellidosNombres: 'ESCOBAR OBREGÓN MESÍAS ENRIQUE',
    cedula: '0602088932',
    telefono: '0995706651',
    correo: 'mesias.escobar@andescollege.edu.ec',
    defaultRole: 'docente',
    assignments: [
      { courseId: '6to-egb', paralelo: 'A', subject: 'Ciencias Naturales', weeklyHours: 5 },
      { courseId: '7mo-egb', paralelo: 'A', subject: 'Ciencias Naturales', weeklyHours: 5 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Biología', weeklyHours: 4 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Biología', weeklyHours: 3 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Biología', weeklyHours: 4 },
    ],
  },
  {
    id: 'doc-11',
    apellidosNombres: 'LÓPEZ MOROCHO JULIO RAMIRO',
    cedula: '0603883414',
    telefono: '0987859626',
    correo: 'julio.lopez@andescollege.edu.ec',
    defaultRole: 'docente',
    assignments: [
      { courseId: '3ro-egb', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
      { courseId: '4to-egb', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
      { courseId: '5to-egb', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
      { courseId: '6to-egb', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
      { courseId: '7mo-egb', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Educación Física', weeklyHours: 2 },
    ],
  },
  {
    id: 'doc-12',
    apellidosNombres: 'MAÑAY SAMPEDRO DANIELA ALEXANDRA',
    cedula: '0605331529',
    telefono: '0991644498',
    correo: 'daniela.manay@andescollege.edu.ec',
    defaultRole: 'docente',
    assignments: [],
  },
  {
    id: 'doc-13',
    apellidosNombres: 'MINO MALDONADO DANIELA ALEJANDRA',
    cedula: '0604555094',
    telefono: '0983419528',
    correo: 'daniela.mino@andescollege.edu.ec',
    defaultRole: 'tutor',
    tutorCourseId: '8vo-egb',
    assignments: [
      { courseId: '4to-egb', paralelo: 'A', subject: 'Ciencias Naturales', weeklyHours: 5 },
      { courseId: '4to-egb', paralelo: 'A', subject: 'Educación Cultural y Artística', weeklyHours: 2 },
      { courseId: '5to-egb', paralelo: 'A', subject: 'Ciencias Naturales', weeklyHours: 5 },
      { courseId: '5to-egb', paralelo: 'A', subject: 'Educación Cultural y Artística', weeklyHours: 2 },
      { courseId: '6to-egb', paralelo: 'A', subject: 'Educación Cultural y Artística', weeklyHours: 2 },
      { courseId: '7mo-egb', paralelo: 'A', subject: 'Educación Cultural y Artística (Música)', weeklyHours: 2 },
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Educación Cultural y Artística', weeklyHours: 2 },
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Acompañamiento Integral en el Aula', weeklyHours: 1 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Educación Cultural y Artística', weeklyHours: 2 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Educación Cultural y Artística', weeklyHours: 2 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Educación Cultural y Artística', weeklyHours: 2 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Educación Cultural y Artística', weeklyHours: 2 },
    ],
  },
  {
    id: 'doc-14',
    apellidosNombres: 'MONTENEGRO LAYEDRA JUAN CARLOS',
    cedula: '0602914533',
    telefono: '0984403748',
    correo: 'juan.montenegro@andescollege.edu.ec',
    defaultRole: 'coordinador',
    tutorCourseId: '10mo-egb',
    superAdminKey: 'Andes1611',
    assignments: [
      { courseId: '1ro-egb', paralelo: 'A', subject: 'Computación', weeklyHours: 2 },
      { courseId: '3ro-egb', paralelo: 'A', subject: 'Computación', weeklyHours: 2 },
      { courseId: '4to-egb', paralelo: 'A', subject: 'Computación', weeklyHours: 2 },
      { courseId: '5to-egb', paralelo: 'A', subject: 'Computación', weeklyHours: 2 },
      { courseId: '6to-egb', paralelo: 'A', subject: 'Computación', weeklyHours: 2 },
      { courseId: '7mo-egb', paralelo: 'A', subject: 'Computación', weeklyHours: 2 },
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Robótica e Informática', weeklyHours: 2 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Robótica e Informática', weeklyHours: 2 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Acompañamiento Integral en el Aula', weeklyHours: 1 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Robótica e Informática', weeklyHours: 2 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Robótica e Informática', weeklyHours: 2 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Robótica e Informática', weeklyHours: 2 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Robótica e Informática', weeklyHours: 2 },
    ],
  },
  {
    id: 'doc-15',
    apellidosNombres: 'PILCO ESTRELLA DAVID GUILLERMO',
    cedula: '0602595365',
    telefono: '0986590109',
    correo: 'david.pilco@andescollege.edu.ec',
    defaultRole: 'docente',
    assignments: [
      { courseId: '6to-egb', paralelo: 'A', subject: 'Matemática', weeklyHours: 0 },
      { courseId: '7mo-egb', paralelo: 'A', subject: 'Matemática', weeklyHours: 0 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Matemática', weeklyHours: 0 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Matemáticas', weeklyHours: 0 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Cívica', weeklyHours: 0 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Matemáticas', weeklyHours: 0 },
    ],
  },
  {
    id: 'doc-19',
    apellidosNombres: 'POMBOZA CAIZA YOSELIN SOLANGE',
    cedula: '',
    telefono: '',
    correo: 'secretaria@andescollege.edu.ec',
    defaultRole: 'secretaria',
    accessKey: 'andes2027',
    assignments: [],
  },
  {
    id: 'doc-16',
    apellidosNombres: 'QUIJOSACA ARGOS JOHANA LIZBETH',
    cedula: '0604883595',
    telefono: '0997011542',
    correo: 'johana.quijosaca@andescollege.edu.ec',
    defaultRole: 'tutor',
    tutorCourseId: '5to-egb',
    assignments: [
      { courseId: '4to-egb', paralelo: 'A', subject: 'Matemática', weeklyHours: 0 },
      { courseId: '5to-egb', paralelo: 'A', subject: 'Matemática', weeklyHours: 0 },
      { courseId: '5to-egb', paralelo: 'A', subject: 'Acompañamiento Integral en el Aula', weeklyHours: 0 },
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Matemática', weeklyHours: 0 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Matemática', weeklyHours: 0 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Matemáticas', weeklyHours: 0 },
    ],
  },
  {
    id: 'doc-17',
    apellidosNombres: 'TADAY ASHQUI MONICA ALEXANDRA',
    cedula: '0604755736',
    telefono: '0979468720',
    correo: 'monica.taday@andescollege.edu.ec',
    defaultRole: 'docente',
    assignments: [
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 0 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 0 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 0 },
      { courseId: '1ro-bgu', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 0 },
      { courseId: '2do-bgu', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 0 },
      { courseId: '3ro-bgu', paralelo: 'A', subject: 'Lengua y Literatura', weeklyHours: 0 },
    ],
  },
  {
    id: 'doc-18',
    apellidosNombres: 'TENEZACA GUAMÁN CAROLINA ROSARIO',
    cedula: '060442328',
    telefono: '0995366817',
    correo: 'carolina.tenezaca@andescollege.edu.ec',
    defaultRole: 'dece',
    tutorCourseId: '9no-egb',
    assignments: [
      { courseId: '8vo-egb', paralelo: 'A', subject: 'Orientación Vocacional y Profesional', weeklyHours: 0 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Acompañamiento Integral en el Aula', weeklyHours: 0 },
      { courseId: '9no-egb', paralelo: 'A', subject: 'Orientación Vocacional y Profesional', weeklyHours: 0 },
      { courseId: '10mo-egb', paralelo: 'A', subject: 'Orientación Vocacional y Profesional', weeklyHours: 0 },
    ],
  },
];

export function getSubjectsForCourse(
  courseId: CourseId,
  teachers: Teacher[] = INITIAL_TEACHERS
): Array<{ subject: string; teacherName: string; teacherCedula: string; weeklyHours: number }> {
  const seen = new Map<
    string,
    { subject: string; teacherName: string; teacherCedula: string; weeklyHours: number }
  >();

  for (const teacher of teachers) {
    for (const assign of teacher.assignments) {
      if (assign.courseId === courseId && !seen.has(assign.subject)) {
        seen.set(assign.subject, {
          subject: assign.subject,
          teacherName: teacher.apellidosNombres,
          teacherCedula: teacher.cedula,
          weeklyHours: assign.weeklyHours,
        });
      }
    }
  }

  return Array.from(seen.values());
}

export function getTeacherForCourseSubject(
  courseId: CourseId,
  subject: string,
  teachers: Teacher[] = INITIAL_TEACHERS
): Teacher | undefined {
  return teachers.find((t) =>
    t.assignments.some((a) => a.courseId === courseId && a.subject === subject)
  );
}

export const INITIAL_STUDENTS: Student[] = [
  // 3ro EGB
  { id: 'est-3-1', apellidos: 'CABEZAS DONOSO', nombres: 'AMAIA LUCIA', cedula: '0650971484', courseId: '3ro-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-3-2', apellidos: 'CAJAMARCA ROMERO', nombres: 'ELIAS EFRAIN', cedula: '0650963150', courseId: '3ro-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-3-3', apellidos: 'ZAMBRANO BERRONES', nombres: 'VANIA VICTORIA', cedula: '0651037798', courseId: '3ro-egb', paralelo: 'A', sexo: 'M' },

  // 4to EGB
  { id: 'est-4-1', apellidos: 'ANDRADE BONIFAZ', nombres: 'RAFAELLA MONSERRATH', cedula: '0650878606', courseId: '4to-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-4-2', apellidos: 'BELTRAN FIGUEROA', nombres: 'MARCOS AGUSTO', cedula: '0650854003', courseId: '4to-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-4-3', apellidos: 'CACERES JACOME', nombres: 'RODRIGO MARTIN', cedula: '0551047525', courseId: '4to-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-4-4', apellidos: 'GAVILANES MONTOYA', nombres: 'GABRIEL VALENTÍN', cedula: '0650833916', courseId: '4to-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-4-5', apellidos: 'TERCERO TADAY', nombres: 'SCARLET NICOLE', cedula: '0650855778', courseId: '4to-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-4-6', apellidos: 'TORRES RÍOS', nombres: 'GHAEL WLADIMIR', cedula: '0650834344', courseId: '4to-egb', paralelo: 'A', sexo: 'H' },

  // 5to EGB
  { id: 'est-5-1', apellidos: 'CEPEDA SANCHEZ', nombres: 'MATIAS BENJAMIN', cedula: '1758246464', courseId: '5to-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-5-2', apellidos: 'HERRERA AGUIAR', nombres: 'LUIS FELIPE', cedula: '1650239336', courseId: '5to-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-5-3', apellidos: 'MENDOZA PEÑAHERRERA', nombres: 'FELIPE SEBASTIAN', cedula: '0650809155', courseId: '5to-egb', paralelo: 'A', sexo: 'H' },

  // 6to EGB
  { id: 'est-6-1', apellidos: 'AUSAY LEÓN', nombres: 'MATÍAS SEBASTIÁN', cedula: '0650715030', courseId: '6to-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-6-2', apellidos: 'VITERI MUÑOZ', nombres: 'ALBA', cedula: '1757699200', courseId: '6to-egb', paralelo: 'A', sexo: 'M' },

  // 7mo EGB
  { id: 'est-7-1', apellidos: 'CALLES GUEVARA', nombres: 'DANIEL MATIAS', cedula: '0650633316', courseId: '7mo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-7-2', apellidos: 'CHULLI PARRA', nombres: 'AXEL FABIÁN', cedula: '0650625007', courseId: '7mo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-7-3', apellidos: 'ENRÍQUEZ CHÁVEZ', nombres: 'MATÍAS ALEXANDER', cedula: '0650625718', courseId: '7mo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-7-4', apellidos: 'RAMIRES ALMEIDA', nombres: 'SOFÍA VALENTINA', cedula: '0650608524', courseId: '7mo-egb', paralelo: 'A', sexo: 'M' },

  // 8vo EGB
  { id: 'est-8-1', apellidos: 'BRITO ARGUELLO', nombres: 'PEDRO FERNANDO', cedula: '', courseId: '8vo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-8-2', apellidos: 'CARVAJAL LARA', nombres: 'NICOLÁS SEBASTIÁN', cedula: '', courseId: '8vo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-8-3', apellidos: 'CRUZ VITERI', nombres: 'DOMINIQUE ROCIO', cedula: '', courseId: '8vo-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-8-4', apellidos: 'HERRERA AGUIAR', nombres: 'ANGELICA SOFIA', cedula: '', courseId: '8vo-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-8-5', apellidos: 'LÓPEZ VILLAVICENCIO', nombres: 'OMAR ANTONIO', cedula: '', courseId: '8vo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-8-6', apellidos: 'MACHADO COELLO', nombres: 'DANNA SHANELL', cedula: '', courseId: '8vo-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-8-7', apellidos: 'MALDONADO MALAN', nombres: 'FELIPE NICOLAS', cedula: '', courseId: '8vo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-8-8', apellidos: 'MONTEROS INSUASTE', nombres: 'AMELIA GIULIANA', cedula: '', courseId: '8vo-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-8-9', apellidos: 'TORRES HUARACA', nombres: 'CHRISTIAN JULIAN', cedula: '', courseId: '8vo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-8-10', apellidos: 'VITERI MUÑOZ', nombres: 'THOA', cedula: '', courseId: '8vo-egb', paralelo: 'A', sexo: 'M' },

  // 9no EGB
  { id: 'est-9-1', apellidos: 'ANDRADE OLALLA', nombres: 'FABIANA SOFÍA', cedula: '0650241862', courseId: '9no-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-9-2', apellidos: 'INGA SILVA', nombres: 'PABLO ANDRE', cedula: '0650391089', courseId: '9no-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-9-3', apellidos: 'MARTÍNEZ RIVERA', nombres: 'DYLAN JOAQUÍN', cedula: '0650250889', courseId: '9no-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-9-4', apellidos: 'MERINO CEDEÑO', nombres: 'CAYETANO', cedula: '0650232614', courseId: '9no-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-9-5', apellidos: 'SOLÍS MIRANDA', nombres: 'JEFF EMILIANO', cedula: '0606417012', courseId: '9no-egb', paralelo: 'A', sexo: 'H' },

  // 10mo EGB
  { id: 'est-10-1', apellidos: 'ALDAZ PACHACAMA', nombres: 'DENNIS RAFAEL', cedula: '0650188089', courseId: '10mo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-10-2', apellidos: 'ANDRADE BONIFAZ', nombres: 'FIORELLA RENATA', cedula: '0650152531', courseId: '10mo-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-10-3', apellidos: 'ANDRADE NARANJO', nombres: 'ANAHI ALEJANDRA', cedula: '0650205974', courseId: '10mo-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-10-4', apellidos: 'BELTRAN FIGUEROA', nombres: 'BENJAMIN ANDRES', cedula: '0650140106', courseId: '10mo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-10-5', apellidos: 'MONTEROS INSUASTE', nombres: 'ASHLEY NICOLE', cedula: '1728014752', courseId: '10mo-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-10-6', apellidos: 'ORBE BONIFAZ', nombres: 'OSWALDO ANDRE', cedula: '0650394661', courseId: '10mo-egb', paralelo: 'A', sexo: 'H' },
  { id: 'est-10-7', apellidos: 'PAREDES CHIMBO', nombres: 'CAMILA ALEJANDRA', cedula: '0650156045', courseId: '10mo-egb', paralelo: 'A', sexo: 'M' },
  { id: 'est-10-8', apellidos: 'SALAZAR QUILUMBANGO', nombres: 'KAMILA ELIZABETH', cedula: '0650217086', courseId: '10mo-egb', paralelo: 'A', sexo: 'M' },

  // 1ro BGU
  { id: 'est-1b-1', apellidos: 'ABARCA NAVEDA', nombres: 'ANTONELLA NATALY', cedula: '0650072184', courseId: '1ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-1b-2', apellidos: 'ALDAS MOLINA', nombres: 'MARIA ALICIA', cedula: '0650106677', courseId: '1ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-1b-3', apellidos: 'BARAHONA LLANGA', nombres: 'ALICIA CAMILA', cedula: '0650087844', courseId: '1ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-1b-4', apellidos: 'BASTIDAS DIAZ', nombres: 'CARLOS GONZALO', cedula: '0650033467', courseId: '1ro-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-1b-5', apellidos: 'CASTRO LASSO', nombres: 'MAYKEL GERMÁN', cedula: '0150523926', courseId: '1ro-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-1b-6', apellidos: 'HERNÁNDEZ AVILÉS', nombres: 'ARIEL FRANCISCO', cedula: '0650075716', courseId: '1ro-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-1b-7', apellidos: 'LÓPEZ TAZA', nombres: 'BENJAMIN XAVIER', cedula: '0650057904', courseId: '1ro-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-1b-8', apellidos: 'MERINO CEDEÑO', nombres: 'FAUSTO', cedula: '0650222656', courseId: '1ro-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-1b-9', apellidos: 'REDROBÁN BAQUERO', nombres: 'CRISTINA LUCERO', cedula: '0606220838', courseId: '1ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-1b-10', apellidos: 'RODRÍGUEZ AMAGUAÑA', nombres: 'DAYRA SCARLET', cedula: '0650506389', courseId: '1ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-1b-11', apellidos: 'ROJAS BURBANO', nombres: 'ANGEL BENJAMÍN', cedula: '0650106503', courseId: '1ro-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-1b-12', apellidos: 'SATÁN TENELEMA', nombres: 'MAITÉ GUADALUPE', cedula: '0650007156', courseId: '1ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-1b-13', apellidos: 'VEINTIMILLA GUALLO', nombres: 'FRANCISCO ANTONIO', cedula: '0650002801', courseId: '1ro-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-1b-14', apellidos: 'ZAVALA FIALLOS', nombres: 'MARCO ALEJANDRO', cedula: '0650466212', courseId: '1ro-bgu', paralelo: 'A', sexo: 'H' },

  // 2do BGU
  { id: 'est-2b-1', apellidos: 'BENÍTEZ CALVA', nombres: 'JULIETH RAFAELA', cedula: '0650308190', courseId: '2do-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-2b-2', apellidos: 'ESPÍN ANGULO', nombres: 'JERSON ALEJANDRO', cedula: '1753627080', courseId: '2do-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-2b-3', apellidos: 'GARCÍA PONCE', nombres: 'MATEO ALEXANDRE', cedula: '', courseId: '2do-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-2b-4', apellidos: 'LONDO ALVAREZ', nombres: 'RACHEL DENNALYM', cedula: '0956124325', courseId: '2do-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-2b-5', apellidos: 'PAZ PACHECO', nombres: 'MARÍA PAULA', cedula: '0650178007', courseId: '2do-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-2b-6', apellidos: 'QUIROZ RONDAL', nombres: 'MATIAS ANTONIO', cedula: '0650057607', courseId: '2do-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-2b-7', apellidos: 'ROSAS ISA', nombres: 'SANTIAGO DAVID', cedula: '0650142011', courseId: '2do-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-2b-8', apellidos: 'SALAZAR FLOR', nombres: 'ABBY FERNANDA', cedula: '0650104854', courseId: '2do-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-2b-9', apellidos: 'VIZUETA GONZÁLEZ', nombres: 'STEPHANNY ANALÍA', cedula: '0650325335', courseId: '2do-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-2b-10', apellidos: 'YANCHA SALAZAR', nombres: 'ARIANA RAFAELA', cedula: '0650533649', courseId: '2do-bgu', paralelo: 'A', sexo: 'M' },

  // 3ro BGU
  { id: 'est-3b-1', apellidos: 'ABARCA NAVEDA', nombres: 'MARÍA DEL CISNE', cedula: '0650188824', courseId: '3ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-3b-2', apellidos: 'CALI SAEZ', nombres: 'EMILY DANIELA', cedula: '0606529097', courseId: '3ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-3b-3', apellidos: 'CARVAJAL LARA', nombres: 'JULIÁN ALEJANDRO', cedula: '0606197036', courseId: '3ro-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-3b-4', apellidos: 'GUARQUILA PEÑAFIEL', nombres: 'PAULA ANDREA', cedula: '0606243517', courseId: '3ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-3b-5', apellidos: 'OROZCO LOVATO', nombres: 'JHOSTIN ALDAHIR', cedula: '0650140882', courseId: '3ro-bgu', paralelo: 'A', sexo: 'H' },
  { id: 'est-3b-6', apellidos: 'SILVA PARRENO', nombres: 'DANNA VALENTINA', cedula: '0606157089', courseId: '3ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-3b-7', apellidos: 'TOVAR ESCOBAR', nombres: 'KRISLY SARAHI', cedula: '1650082348', courseId: '3ro-bgu', paralelo: 'A', sexo: 'M' },
  { id: 'est-3b-8', apellidos: 'VALDIVIESO MARTÍNEZ', nombres: 'ANTHONY GEOVANNY', cedula: '0650099666', courseId: '3ro-bgu', paralelo: 'A', sexo: 'H' },
];

export const INITIAL_SHEETS: EvaluationSheet[] = [...IMPORTED_DRIVE_SHEETS];
