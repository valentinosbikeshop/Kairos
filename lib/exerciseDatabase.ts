import {
  CalisthenicsDynamicSet,
  CalisthenicsIsometricSet,
  CardioDiscipline,
  CyclingSet,
  ExerciseCatalogItem,
  HypertrophySet,
  HyroxSet,
  JumpRopeSet,
  RunningSet,
  StrengthSet,
  SwimmingSet,
  TrainingMode,
  WorkoutExercise,
  WorkoutSession,
} from '@/types/kairos';
import {
  calculateJumpRopeRpm,
  calculateRunningPaceSecPerKm,
  calculateSwimPaceSecPer100m,
  formatMmSs,
} from '@/lib/formatters';

export const BUILTIN_EXERCISES: ExerciseCatalogItem[] = [
  // ===================== HIPERTROFIA — HOMBROS =====================
  {
    id: 'hyp_barbell_military_press',
    name: 'Press Militar con Barra',
    aliases: ['press militar', 'militar barra', 'ohp', 'overhead press', 'press hombro barra', 'press frontal'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoide Anterior / Medio',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Antebrazos verticales vistos de frente y abdomen firme sin arquear en exceso.',
  },
  {
    id: 'hyp_db_shoulder_press',
    name: 'Press Militar con Mancuernas',
    aliases: ['press militar mancuernas', 'press de hombros', 'shoulder press', 'press hombro sentado', 'press militar con mancuernas (sentado)', 'press militar con mancuernas sentado', 'press militar sentado'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoide Anterior',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Empuja en el plano escapular (codos 30° adelante) cuidando la articulación.',
  },
  {
    id: 'hyp_smith_military_press',
    name: 'Press Militar en Multipower',
    aliases: ['press militar smith', 'press hombro multipower', 'militar guiado', 'press militar en multipower (smith)'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoide Anterior',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Banco a 75-80° para alinear fibras del deltoide anterior con máxima estabilidad.',
  },
  {
    id: 'hyp_cable_lateral_raise',
    name: 'Elevaciones Laterales en Polea',
    aliases: ['vuelos laterales', 'laterales polea', 'hombro lateral', 'lateral raise'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoide Lateral',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Polea a la altura de la muñeca para máxima tensión desde el inicio del movimiento.',
  },
  {
    id: 'hyp_db_lateral_raise',
    name: 'Elevaciones Laterales con Mancuernas',
    aliases: ['vuelos laterales mancuernas', 'apertura hombro', 'laterales hombro'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoide Lateral',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Piensa en lanzar las mancuernas lejos hacia las paredes, no en encoger trapecios.',
  },
  {
    id: 'hyp_reverse_pec_deck',
    name: 'Pájaros en Máquina',
    aliases: ['pajaros', 'vuelos posteriores', 'rear delt', 'rear delt fly machine', 'rear delt machine', 'pec deck inverso', 'hombro posterior', 'pájaros en máquina / deltoide posterior', 'deltoide posterior maquina'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoide Posterior',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Aleja las manos en arco amplio sin juntar las escápulas al principio.',
  },
  {
    id: 'hyp_face_pull',
    name: 'Face Pull en Polea Alta',
    aliases: ['facepull', 'tiron a la cara', 'rotacion externa hombro', 'deltoide posterior cuerda', 'face pull en polea alta (cuerda)', 'face pull con cuerda'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoide Posterior / Manguito Rotador',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Lleva los pulgares hacia las orejas terminando en rotación externa.',
  },

  // ===================== HIPERTROFIA — TRÍCEPS =====================
  {
    id: 'hyp_ez_skullcrusher',
    name: 'Press Francés con Barra EZ',
    aliases: ['rompecabezas', 'rompe cabezas', 'rompecraneos', 'rompe craneos', 'press frances', 'skullcrusher', 'skull crusher', 'press francés con barra ez (rompecráneos)'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps (Cabeza Larga y Medial)',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Inclina los brazos ligeramente hacia atrás de la cabeza para mantener tensión constante.',
  },
  {
    id: 'hyp_db_skullcrusher',
    name: 'Press Francés con Mancuernas',
    aliases: ['rompecabezas mancuernas', 'rompe cabezas mancuernas', 'rompecraneos mancuernas', 'press frances mancuernas', 'press francés con mancuernas (rompecabezas neutro)', 'rompecabezas neutro'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Agarre neutro amigable con codos y muñecas bajando a los lados de las sienes.',
  },
  {
    id: 'hyp_katana_triceps_ext',
    name: 'Extensión Katana en Polea',
    aliases: ['triceps tras nuca polea', 'extension overhead', 'katana triceps', 'rompecabezas polea', 'copa polea', 'press francés en polea / extensión katana', 'extension katana'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps (Cabeza Larga)',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Codos arriba estirando la cabeza larga del tríceps; +40% hipertrofia según estudios.',
  },
  {
    id: 'hyp_overhead_db_copa',
    name: 'Extensión de Tríceps Tras Nuca',
    aliases: ['copa a dos manos', 'copa triceps', 'copa mancuerna', 'trasnuca triceps', 'extensión de tríceps tras nuca (copa)', 'copa con mancuerna'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps (Cabeza Larga)',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Baja profundo detrás de la nuca manteniendo costillas cerradas.',
  },
  {
    id: 'hyp_triceps_pushdown',
    name: 'Extensión de Tríceps en Polea Alta',
    aliases: ['triceps polea', 'jalon triceps', 'cuerda triceps', 'mecate triceps', 'pushdown', 'extensión de tríceps en polea alta (barra o cuerda)', 'pushdown triceps'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps Lateral y Medial',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Codos fijos al costado y bloqueo completo abajo.',
  },
  {
    id: 'hyp_jm_press_smith',
    name: 'JM Press en Multipower',
    aliases: ['jm press', 'fondos maquina', 'press cerrado triceps', 'jm press en multipower / fondos en máquina', 'fondos en maquina'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Híbrido entre press cerrado y rompecráneos con gran carga mecánica.',
  },

  // ===================== HIPERTROFIA — PECTORAL =====================
  {
    id: 'hyp_incline_db_press',
    name: 'Press Inclinado con Mancuernas',
    aliases: ['pecho inclinado', 'banca inclinada mancuernas', 'incline press', 'incline dumbbell press', 'incline dumbbell bench press', 'incline db press', 'press superior', 'press inclinado con mancuernas (30°)', 'press inclinado 30'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Superior',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Baja profundo estirando fibras claviculares con codos a 45-60°.',
  },
  {
    id: 'hyp_incline_barbell_press',
    name: 'Press Banca Inclinado con Barra',
    aliases: ['banca inclinada barra', 'press inclinado multipower', 'pecho superior barra', 'press banca inclinado con barra / smith'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Superior',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Toca la parte alta del pecho justo bajo las clavículas con control.',
  },
  {
    id: 'hyp_flat_bench_press',
    name: 'Press de Banca Plano',
    aliases: ['press de banca', 'bench press', 'pecho plano', 'banca plana', 'press banca plano con barra', 'press banca plano', 'press de banca plano'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Medio',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Escápulas retraídas contra el banco y excéntrica controlada de 2s.',
  },
  {
    id: 'hyp_flat_db_press',
    name: 'Press Plano con Mancuernas',
    aliases: ['pecho mancuernas', 'banca mancuernas', 'flat dumbbell press'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Medio',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Aprovecha el rango extra de estiramiento abajo frente a la barra.',
  },
  {
    id: 'hyp_chest_press_machine',
    name: 'Press de Pecho Convergente en Máquina',
    aliases: [
      'maquina pecho',
      'chest press',
      'hammer pecho',
      'press plano maquina',
      'press plano en maquina',
      'press pecho maquina',
      'press banca en maquina',
      'press horizontal maquina',
    ],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Estabilidad ideal para llegar a RIR 0-1 sin riesgo.',
  },
  {
    id: 'hyp_cable_crossover',
    name: 'Cruce de Poleas para Pectoral',
    aliases: ['cruces polea', 'cristos polea', 'cable fly', 'aperturas polea'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Abraza un árbol amplio y pausa 1s juntando los brazos frente al esternón.',
  },
  {
    id: 'hyp_pec_deck',
    name: 'Aperturas en Pec Deck',
    aliases: ['mariposa pecho', 'contractora pecho', 'cristos', 'aperturas pecho', 'flyes', 'aperturas en pec deck / cristos', 'pec deck', 'peck deck', 'aperturas en peck deck'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Pecho alto sin despegar la espalda al abrir.',
  },
  {
    id: 'hyp_chest_dips',
    name: 'Fondos en Paralelas',
    aliases: ['fondos pecho', 'paralelas pecho', 'dips pecho', 'fondos en paralelas (énfasis pectoral)', 'fondos enfasis pectoral'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Inferior',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Inclina el torso 30° hacia adelante bajando a máximo estiramiento cómodo.',
  },

  // ===================== HIPERTROFIA — ESPALDA =====================
  {
    id: 'hyp_neutral_lat_pulldown',
    name: 'Jalón al Pecho Agarre Neutro',
    aliases: ['jalon pecho', 'polea al pecho', 'lat pulldown', 'lat pulldown neutral grip', 'jalon cerrado', 'jalon triangulo', 'jalón al pecho agarre neutro / cerrado', 'jalon neutro'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal Ancho',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Lleva los codos pegados hacia la cadera.',
  },
  {
    id: 'hyp_wide_lat_pulldown',
    name: 'Jalón al Pecho Prono Ancho',
    aliases: ['jalon abierto', 'jalon dorsal', 'polea alta espalda', 'dominada polea'],
    mode: 'hypertrophy',
    muscleGroup: 'Espalda Alta / Dorsal',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Baja los hombros lejos de las orejas antes de tirar.',
  },
  {
    id: 'hyp_one_arm_db_row',
    name: 'Remo con Mancuerna a Una Mano',
    aliases: ['serrucho', 'remo serrucho', 'remo mancuerna', 'remo unilateral', 'remo con mancuerna a una mano (serrucho)'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal Ancho',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Traza un arco llevando la mancuerna hacia el bolsillo de la cadera.',
  },
  {
    id: 'hyp_pendlay_row',
    name: 'Remo Pendlay con Barra',
    aliases: ['remo barra', 'barbell row', 'remo 90 grados', 'remo inclinado', 'remo con barra ( inclinado / pendlay )', 'remo pendlay'],
    mode: 'hypertrophy',
    muscleGroup: 'Espalda Media / Dorsal',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Torso firme sin balancear la zona lumbar.',
  },
  {
    id: 'hyp_low_cable_row',
    name: 'Remo en Polea Baja',
    aliases: ['remo sentado', 'remo gironda', 'polea baja espalda', 'seated row', 'seated cable row', 'remo en polea baja (gironda)', 'gironda'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal / Romboides',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Deja estirar escápulas adelante con torso firme y retrae completo atrás.',
  },
  {
    id: 'hyp_chest_supported_row',
    name: 'Remo con Pecho Apoyado',
    aliases: ['remo pecho apoyado', 'remo con pecho apoyado en maquina', 'hammer espalda', 'remo maquina apoyado'],
    mode: 'hypertrophy',
    muscleGroup: 'Espalda Alta / Trapecio Medio',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Codos abiertos a 60° para máxima densidad de espalda alta sin fatiga lumbar.',
  },
  {
    id: 'hyp_cable_pullover',
    name: 'Pullover en Polea Alta',
    aliases: ['pullover espalda', 'jalon brazos rectos', 'pull over'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal Ancho',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Codos semirrígidos empujando la barra hacia los muslos.',
  },

  // ===================== HIPERTROFIA — BÍCEPS =====================
  {
    id: 'hyp_barbell_curl',
    name: 'Curl de Bíceps con Barra',
    aliases: ['curl barra', 'biceps barra', 'curl barra z', 'barbell curl', 'curl de bíceps con barra (recta o ez)', 'curl barra recta', 'curl barra ez'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps Braquial',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Codos debajo de los hombros sin columpiar la cadera.',
  },
  {
    id: 'hyp_preacher_curl',
    name: 'Curl Predicador en Banco Scott',
    aliases: ['banco scott', 'predicador', 'scott curl', 'biceps predicador', 'preacher curl', 'preacher curl ez bar', 'curl predicador con barra z'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps / Braquial',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Máxima tensión abajo: baja controlado hasta casi extender completo.',
  },
  {
    id: 'hyp_bayesian_curl',
    name: 'Curl Bayesiano en Polea',
    aliases: ['curl polea espalda', 'biceps estiramiento', 'bayesian', 'curl polea baja', 'curl bayesiano en polea baja', 'curl bayesiano'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps (Cabeza Larga)',
    defaultRestSeconds: 90,
    biomechanicalCue: 'De espaldas a la polea con el codo detrás del torso.',
  },
  {
    id: 'hyp_incline_db_curl',
    name: 'Curl Inclinado con Mancuernas',
    aliases: ['biceps banco inclinado', 'curl mancuernas sentado', 'curl alterno'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Gira el meñique hacia afuera al subir.',
  },
  {
    id: 'hyp_hammer_curl',
    name: 'Curl Martillo con Mancuernas',
    aliases: ['martillo biceps', 'hammer curl', 'antebrazo biceps', 'curl martillo (mancuernas o cuerda)', 'curl martillo', 'martillo mancuernas'],
    mode: 'hypertrophy',
    muscleGroup: 'Braquiorradial / Braquial',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Agarre neutro estricto para grosor de brazo y antebrazo.',
  },

  // ===================== HIPERTROFIA — PIERNA Y CORE =====================
  {
    id: 'hyp_hack_squat',
    name: 'Sentadilla Hack Profunda',
    aliases: ['jaca', 'sentadilla jaca', 'hack squat', 'maquina hack'],
    mode: 'hypertrophy',
    muscleGroup: 'Cuádriceps',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Baja profundo hasta tocar gemelo con isquio sin despegar cadera del respaldo.',
  },
  {
    id: 'hyp_leg_press_45',
    name: 'Prensa de Piernas 45°',
    aliases: ['prensa', 'leg press', 'prensa inclinada'],
    mode: 'hypertrophy',
    muscleGroup: 'Cuádriceps / Glúteo',
    defaultRestSeconds: 150,
    biomechanicalCue: 'No bloquees rodillas de golpe arriba y baja profundo con sacro pegado.',
  },
  {
    id: 'hyp_leg_extension_stretch',
    name: 'Extensión de Cuádriceps en Máquina',
    aliases: ['sillon cuadriceps', 'camilla cuadriceps', 'leg extension', 'extensiones pierna'],
    mode: 'hypertrophy',
    muscleGroup: 'Cuádriceps (Recto Femoral)',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Inclina el respaldo ligeramente atrás para estirar más el recto femoral.',
  },
  {
    id: 'hyp_bulgarian_split_squat',
    name: 'Sentadilla Búlgara',
    aliases: ['bulgaras', 'estocada bulgara', 'split squat', 'bulgarian split squat', 'bulgarian squat'],
    mode: 'hypertrophy',
    muscleGroup: 'Cuádriceps / Glúteo',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Baja vertical para cuádriceps o inclina levemente el torso para glúteo.',
  },
  {
    id: 'hyp_walking_lunges',
    name: 'Zancadas con Mancuernas',
    aliases: ['estocadas', 'zancadas', 'desplantes', 'lunges', 'zancadas / estocadas con mancuernas', 'estocadas con mancuernas', 'walking lunges'],
    mode: 'hypertrophy',
    muscleGroup: 'Glúteo / Cuádriceps',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Paso controlado empujando fuerte con toda la planta del pie delantero.',
  },
  {
    id: 'hyp_seated_leg_curl',
    name: 'Curl Femoral Sentado',
    aliases: ['isquios sentado', 'camilla sentado', 'femoral sentado', 'leg curl sentado', 'seated leg curl'],
    mode: 'hypertrophy',
    muscleGroup: 'Isquiosurales',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Genera ~50% más crecimiento que el tumbado gracias al estiramiento de cadera.',
  },
  {
    id: 'hyp_lying_leg_curl',
    name: 'Curl Femoral Tumbado',
    aliases: ['camilla femoral', 'isquios acostado', 'femoral acostado', 'femoral tumbado', 'lying leg curl', 'curl femoral acostado'],
    mode: 'hypertrophy',
    muscleGroup: 'Isquiosurales',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Mantén la cadera pegada al acolchado durante toda la subida.',
  },
  {
    id: 'hyp_rdl',
    name: 'Peso Muerto Rumano',
    aliases: ['rumano', 'pmr', 'peso muerto piernas semirrigidas', 'isquios barra', 'peso muerto rumano (rdl)', 'peso muerto rumano con barra', 'rdl', 'romanian deadlift'],
    mode: 'hypertrophy',
    muscleGroup: 'Isquiosurales / Glúteo',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Empuja la cadera hacia atrás rozando los muslos con la barra.',
  },
  {
    id: 'hyp_hip_thrust',
    name: 'Hip Thrust con Barra',
    aliases: ['puente gluteo', 'empuje cadera', 'gluteo barra', 'hip thrust / empuje de cadera', 'empuje de cadera', 'hip thrust'],
    mode: 'hypertrophy',
    muscleGroup: 'Glúteo Mayor',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Tibia vertical arriba y pausa 1s apretando glúteos sin arquear espalda baja.',
  },
  {
    id: 'hyp_standing_calf_raise',
    name: 'Elevación de Talones de Pie',
    aliases: ['gemelos', 'pantorrilla de pie', 'pantorrillas de pie', 'calf raise', 'standing calf raise', 'elevación de talones de pie (gemelos)', 'gemelos de pie'],
    mode: 'hypertrophy',
    muscleGroup: 'Gastrocnemio / Pantorrilla',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Pausa 2s abajo en máximo estiramiento; ahí ocurre la mayor hipertrofia de gemelo.',
  },
  {
    id: 'hyp_seated_calf_raise',
    name: 'Elevación de Talones Sentado',
    aliases: ['costurera', 'soleo', 'pantorrilla sentado', 'pantorrillas sentado', 'seated calf raise', 'gemelo sentado', 'elevación de talones sentado (sóleo / costurera)'],
    mode: 'hypertrophy',
    muscleGroup: 'Sóleo',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Rango completo sin rebotar.',
  },
  {
    id: 'hyp_cable_crunch',
    name: 'Crunch Abdominal en Polea Alta',
    aliases: ['abdominales polea', 'abs con peso', 'crunch arrodillado', 'cable crunch'],
    mode: 'hypertrophy',
    muscleGroup: 'Recto Abdominal',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Enrolla la columna acercando costillas a la pelvis.',
  },
  // --- Pierna & Glúteo Expandido ---
  {
    id: 'hyp_smith_squat',
    name: 'Sentadilla en Multipower (Smith)',
    aliases: ['sentadilla en smith', 'smith squat', 'sentadilla multipower', 'sentadilla guiada'],
    mode: 'hypertrophy',
    muscleGroup: 'Cuádriceps / Glúteos',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Adelanta ligeramente los pies respecto a la barra para maximizar la flexión de rodilla.',
  },
  {
    id: 'hyp_pendulum_squat',
    name: 'Sentadilla Péndulo en Máquina',
    aliases: ['sentadilla pendulo', 'pendulum squat', 'maquina pendulo'],
    mode: 'hypertrophy',
    muscleGroup: 'Cuádriceps (Vasto Lateral y Medial)',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Baja en arco profundo manteniendo los talones apoyados sin despegar la lumbar.',
  },
  {
    id: 'hyp_hip_adductor_machine',
    name: 'Aductor de Cadera en Máquina',
    aliases: ['aductor de cadera', 'aduccion de cadera en maquina', 'aduccion de cadera', 'aductores en maquina', 'maquina de aductores', 'hip adduction', 'hip adductor machine', 'cierre de piernas'],
    mode: 'hypertrophy',
    muscleGroup: 'Aductores (Mayor, Largo y Corto)',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Controla la apertura excéntrica hasta el estiramiento máximo y cierra sin impulso.',
  },
  {
    id: 'hyp_hip_abductor_machine',
    name: 'Abductor de Cadera en Máquina',
    aliases: ['abductor de cadera', 'abduccion de cadera en maquina', 'abduccion de cadera', 'abductores en maquina', 'maquina de abductores', 'hip abduction', 'hip abductor machine', 'apertura de piernas'],
    mode: 'hypertrophy',
    muscleGroup: 'Glúteo Medio y Menor',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Inclina ligeramente el torso hacia adelante si buscas mayor activación del glúteo medio.',
  },
  {
    id: 'hyp_horizontal_leg_press',
    name: 'Prensa Horizontal en Máquina',
    aliases: ['prensa horizontal', 'prensa sentada', 'prensa de placas', 'horizontal leg press'],
    mode: 'hypertrophy',
    muscleGroup: 'Cuádriceps y Glúteos',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Mantén rodillas alineadas con punteras y controla la fase excéntrica en 2-3 segundos.',
  },
  {
    id: 'hyp_belt_squat',
    name: 'Sentadilla en Belt Squat',
    aliases: ['belt squat', 'sentadilla con cinturon', 'sentadilla pit shark'],
    mode: 'hypertrophy',
    muscleGroup: 'Cuádriceps',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Carga axial cero en columna; desciende verticalmente empujando rodillas hacia adelante.',
  },
  {
    id: 'hyp_sissy_squat',
    name: 'Sentadilla Sissy',
    aliases: ['sissy squat', 'sentadilla sissy en banco', 'extension sissy'],
    mode: 'hypertrophy',
    muscleGroup: 'Recto Femoral / Cuádriceps',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Alinea rodillas, cadera y torso en una línea rígida descendiendo en estiramiento extremo.',
  },
  {
    id: 'hyp_cable_glute_kickback',
    name: 'Patada de Glúteo en Polea Baja',
    aliases: ['patada de gluteo', 'patada en polea', 'glute kickback', 'extension de cadera en polea'],
    mode: 'hypertrophy',
    muscleGroup: 'Glúteo Mayor',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Extiende la cadera a 20-30° hacia atrás/afuera sin arquear la zona lumbar.',
  },
  {
    id: 'hyp_smith_split_squat',
    name: 'Búlgara / Zancada en Multipower (Smith)',
    aliases: ['zancada en smith', 'bulgara en smith', 'split squat smith'],
    mode: 'hypertrophy',
    muscleGroup: 'Cuádriceps y Glúteos',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Estabilidad total de la máquina para llevar la pierna delantera al fallo técnico seguro.',
  },
  {
    id: 'hyp_step_up_db',
    name: 'Subida al Cajón con Mancuernas (Step-Up)',
    aliases: ['step up', 'subida al cajon', 'subida a banco'],
    mode: 'hypertrophy',
    muscleGroup: 'Glúteos y Cuádriceps',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Sube exclusivamente empujando con el talón de la pierna elevada, sin impulsarte desde abajo.',
  },
  {
    id: 'hyp_hyperextension_glute',
    name: 'Hiperextensión Lumbar / Glúteo a 45°',
    aliases: ['hiperextensiones', 'banco de lumbares', 'back extension', 'extension de cadera 45'],
    mode: 'hypertrophy',
    muscleGroup: 'Glúteos / Erectores',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Redondea suavemente la espalda alta para aislar glúteos e isquios en la extensión de cadera.',
  },
  {
    id: 'hyp_reverse_hyper',
    name: 'Hiperextensión Inversa (Reverse Hyper)',
    aliases: ['reverse hyper', 'hiperextension inversa'],
    mode: 'hypertrophy',
    muscleGroup: 'Glúteos e Isquiosurales',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Controla el balanceo evitando golpear la lumbar en el punto más alto.',
  },
  {
    id: 'hyp_goblet_squat',
    name: 'Sentadilla Goblet con Mancuerna',
    aliases: ['goblet squat', 'sentadilla copa', 'sentadilla con mancuerna'],
    mode: 'hypertrophy',
    muscleGroup: 'Cuádriceps',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Codos apuntando al suelo pegados al torso; baja profundo entre tus caderas.',
  },
  {
    id: 'hyp_smith_rdl',
    name: 'Peso Muerto Rumano en Multipower (Smith)',
    aliases: ['rdl en smith', 'rumano en multipower', 'peso muerto rumano smith'],
    mode: 'hypertrophy',
    muscleGroup: 'Isquiosurales y Glúteos',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Empuja la cadera hacia atrás deslizando la barra pegada a los muslos hasta sentir estiramiento isquiosural.',
  },
  {
    id: 'hyp_db_rdl',
    name: 'Peso Muerto Rumano con Mancuernas',
    aliases: ['rdl con mancuernas', 'rumano mancuernas', 'peso muerto con mancuernas'],
    mode: 'hypertrophy',
    muscleGroup: 'Isquiosurales y Glúteos',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Desciende las mancuernas rozando los cuádriceps mientras mantienes bisagra de cadera estricta.',
  },
  {
    id: 'hyp_single_leg_curl',
    name: 'Curl Femoral Unilateral de Pie en Máquina',
    aliases: ['femoral de pie', 'curl femoral a una pierna', 'standing leg curl'],
    mode: 'hypertrophy',
    muscleGroup: 'Isquiosurales',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Fija el muslo contra la almohadilla evitando flexionar la cadera al subir el peso.',
  },
  {
    id: 'hyp_nordic_curl',
    name: 'Curl Nórdico de Isquiosurales',
    aliases: ['nordic curl', 'curl nordico'],
    mode: 'hypertrophy',
    muscleGroup: 'Isquiosurales',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Frena la caída excéntrica durante 3-5 segundos manteniendo la cadera completamente extendida.',
  },
  {
    id: 'hyp_smith_hip_thrust',
    name: 'Hip Thrust en Multipower (Smith)',
    aliases: ['hip thrust en smith', 'empuje de cadera multipower'],
    mode: 'hypertrophy',
    muscleGroup: 'Glúteo Mayor',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Escápulas apoyadas sobre el banco, mentón recogido y bloqueo pélvico de 1 segundo arriba.',
  },
  {
    id: 'hyp_machine_hip_thrust',
    name: 'Hip Thrust en Máquina (Glute Builder)',
    aliases: ['hip thrust en maquina', 'glute drive', 'maquina de gluteo'],
    mode: 'hypertrophy',
    muscleGroup: 'Glúteo Mayor',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Ajusta el cinturón sobre la pelvis y realiza extensión completa sin hiperextender la lumbar.',
  },
  {
    id: 'hyp_calf_leg_press',
    name: 'Elevación de Talones en Prensa 45°',
    aliases: ['gemelos en prensa', 'pantorrillas en prensa', 'pantorrilla en prensa', 'calf raise on leg press', 'leg press calf raise'],
    mode: 'hypertrophy',
    muscleGroup: 'Pantorrillas (Gemelos)',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Pausa de 2 segundos en estiramiento máximo en el fondo de cada repetición.',
  },
  {
    id: 'hyp_tibialis_raise',
    name: 'Elevación de Tibial Anterior',
    aliases: ['tibialis raise', 'tibial anterior'],
    mode: 'hypertrophy',
    muscleGroup: 'Tibial Anterior',
    defaultRestSeconds: 60,
    biomechanicalCue: 'Dorsiflexión completa llevando el empeine lo más alto posible hacia la tibia.',
  },
  // --- Pectoral Expandido ---
  {
    id: 'hyp_decline_barbell_press',
    name: 'Press de Banca Declinado con Barra',
    aliases: ['press declinado', 'banca declinada', 'decline bench press'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Inferior',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Trayectoria hacia el esternón inferior manteniendo retracción escapular constante.',
  },
  {
    id: 'hyp_decline_db_press',
    name: 'Press Declinado con Mancuernas',
    aliases: ['press declinado mancuernas', 'declinado c/manc'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Inferior',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Desciende profundo abriendo el pecho en el banco declinado sin juntar mancuernas en exceso.',
  },
  {
    id: 'hyp_smith_incline_press',
    name: 'Press Inclinado en Multipower (Smith)',
    aliases: ['press inclinado smith', 'inclinado en multipower', 'smith incline press', 'banca inclinada en multipower', 'banca inclinada en smith'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Superior (Clavicular)',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Banco a 30°; desciende la barra guiada hasta la parte superior del pecho bajo la clavícula.',
  },
  {
    id: 'hyp_smith_flat_press',
    name: 'Press Plano en Multipower (Smith)',
    aliases: ['press plano smith', 'banca en smith', 'multipower pecho'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Medio',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Máxima estabilidad para sobrecarga mecánica directa en fibras esternales del pectoral.',
  },
  {
    id: 'hyp_incline_machine_press',
    name: 'Press Inclinado en Máquina Convergente',
    aliases: ['press inclinado maquina', 'hammer inclinado', 'incline chest press machine'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Superior (Clavicular)',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Empuja en el plano escapular aprovechando el arco convergente hasta el fallo muscular.',
  },
  {
    id: 'hyp_decline_machine_press',
    name: 'Press Declinado en Máquina (Hammer)',
    aliases: ['hammer declinado', 'press inferior maquina'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Inferior',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Hombros deprimidos hacia abajo; enfoca la tensión en fibras abdominales/esternales.',
  },
  {
    id: 'hyp_flat_db_fly',
    name: 'Aperturas Planas con Mancuernas',
    aliases: ['aperturas mancuernas', 'dumbbell fly', 'cristos con mancuernas'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Codos semiflexionados fijos; prioriza el estiramiento profundo sin forzar la cápsula anterior.',
  },
  {
    id: 'hyp_incline_db_fly',
    name: 'Aperturas Inclinadas con Mancuernas',
    aliases: ['aperturas inclinadas', 'incline dumbbell fly'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Superior',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Traza un arco amplio en banco a 30° enfocando la tensión en el haz clavicular.',
  },
  {
    id: 'hyp_low_to_high_cable_fly',
    name: 'Cruces en Polea Baja a Alta',
    aliases: ['cruces desde abajo', 'low to high cable fly', 'cruce polea inferior'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Superior',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Eleva los puños hacia la altura de la barbilla cruzando ligeramente frente al esternón superior.',
  },
  {
    id: 'hyp_high_to_low_cable_fly',
    name: 'Cruces en Polea Alta (Pectoral Inferior)',
    aliases: ['cruces desde arriba', 'high to low cable fly', 'cruce polea alta'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral Inferior',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Inclina levemente el torso adelante y junta las manos por debajo de la línea del ombligo.',
  },
  {
    id: 'hyp_db_pullover',
    name: 'Pullover con Mancuerna',
    aliases: ['pullover mancuerna', 'pull over mancuerna'],
    mode: 'hypertrophy',
    muscleGroup: 'Pectoral / Dorsal',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Baja la mancuerna detrás de la cabeza manteniendo caja torácica expandida y brazos casi rectos.',
  },
  // --- Espalda & Trapecio Expandido ---
  {
    id: 'hyp_tbar_row',
    name: 'Remo en Barra T con Apoyo (T-Bar Row)',
    aliases: ['remo en t', 'remos en t', 'remo t', 't bar row', 'remo barra t', 'remo gironda barra t', 'remo con apoyo al pecho'],
    mode: 'hypertrophy',
    muscleGroup: 'Espalda Media y Dorsal',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Estabilidad total del torso contra la almohadilla para traccionar pesado con codos hacia atrás.',
  },
  {
    id: 'hyp_landmine_row',
    name: 'Remo en Punta / Landmine Unilateral',
    aliases: ['remo en punta', 'landmine row', 'meadows row', 'remo meadows'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal Ancho',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Permite una protracción escapular profunda al bajar y contracción dorsal máxima arriba.',
  },
  {
    id: 'hyp_barbell_row',
    name: 'Remo con Barra Libre (Inclinado)',
    aliases: ['remo con barra', 'remo yates', 'barbell row', 'bent over row'],
    mode: 'hypertrophy',
    muscleGroup: 'Espalda Alta y Dorsal',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Torso firme entre 30-45°; lleva la barra hacia la cintura o abdomen bajo sin balanceo.',
  },
  {
    id: 'hyp_smith_row',
    name: 'Remo en Multipower (Smith)',
    aliases: ['remo en smith', 'remo multipower'],
    mode: 'hypertrophy',
    muscleGroup: 'Espalda Media',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Trayectoria fija que elimina demanda de estabilización para aislar dorsales y romboides.',
  },
  {
    id: 'hyp_high_row_machine',
    name: 'Jalón / Remo Alto en Máquina Convergente (High Row)',
    aliases: ['high row', 'remo alto maquina', 'hammer high row', 'dy row'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal y Trapecio Medio',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Tira llevando codos en diagonal hacia las costillas, soltando escápulas al estirar.',
  },
  {
    id: 'hyp_low_row_machine',
    name: 'Remo Bajo en Máquina Convergente (Low Row)',
    aliases: ['low row machine', 'remo hammer bajo', 'remo convergente'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal Ancho',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Pecho pegado al soporte; tracciona con los codos pegados al costado hacia la cadera.',
  },
  {
    id: 'hyp_supine_lat_pulldown',
    name: 'Jalón al Pecho Agarre Supino',
    aliases: ['jalon supino', 'lat pulldown supino', 'jalon cerrado supino'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal Ancho',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Agarre al ancho de hombros con palmas hacia ti para favorecer extensión de hombro del dorsal.',
  },
  {
    id: 'hyp_close_lat_pulldown',
    name: 'Jalón al Pecho Agarre Estrecho (Triángulo)',
    aliases: ['jalon triangulo', 'jalon agarre v', 'close grip pulldown'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal Ancho',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Lleva el triángulo hacia el esternón superior deprimendo los hombros antes de flexionar codos.',
  },
  {
    id: 'hyp_single_arm_cable_pulldown',
    name: 'Jalón Unilateral en Polea Alta (Iliac Pulldown)',
    aliases: ['jalon unilateral', 'iliac pulldown', 'jalon a una mano'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal (Fibras Ilíacas)',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Alinea el cable con tu brazo y dirige el codo hacia la cresta ilíaca de ese mismo lado.',
  },
  {
    id: 'hyp_single_arm_cable_row',
    name: 'Remo Unilateral Sentado en Polea Baja',
    aliases: ['remo unilateral polea', 'single arm cable row', 'remo a una mano polea'],
    mode: 'hypertrophy',
    muscleGroup: 'Dorsal Ancho',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Permite una ligera rotación torácica al estirar y contrae el dorsal pegando el codo al flanco.',
  },
  {
    id: 'hyp_barbell_shrugs',
    name: 'Encogimientos de Trapecio con Barra',
    aliases: ['encogimientos barra', 'shrugs', 'trapecio con barra'],
    mode: 'hypertrophy',
    muscleGroup: 'Trapecio Superior',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Eleva hombros ligeramente en dirección a las orejas con pausa de 1s arriba, sin rotarlos.',
  },
  {
    id: 'hyp_db_shrugs',
    name: 'Encogimientos de Trapecio con Mancuernas',
    aliases: ['encogimientos mancuernas', 'trapecio mancuernas', 'dumbbell shrugs'],
    mode: 'hypertrophy',
    muscleGroup: 'Trapecio Superior',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Brazos extendidos a los lados en ángulo natural; evita doblar los codos al encoger.',
  },
  {
    id: 'hyp_kelso_shrugs',
    name: 'Kelso Shrugs en Banco Inclinado',
    aliases: ['kelso shrugs', 'encogimientos kelso', 'trapecio medio banco'],
    mode: 'hypertrophy',
    muscleGroup: 'Trapecio Medio y Romboides',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Pecho apoyado a 45°; junta las escápulas con brazos totalmente rectos.',
  },
  // --- Hombros Expandido ---
  {
    id: 'hyp_arnold_press',
    name: 'Press Arnold con Mancuernas',
    aliases: ['press arnold', 'arnold press', 'hombro arnold'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoides Anterior y Lateral',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Inicia con palmas supinas frente al rostro y rota suavemente hasta pronación al extender.',
  },
  {
    id: 'hyp_machine_shoulder_press',
    name: 'Press de Hombros en Máquina Convergente',
    aliases: ['press hombro maquina', 'maquina de hombros', 'shoulder press machine'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoides Anterior',
    defaultRestSeconds: 105,
    biomechanicalCue: 'Respaldo firme; empuja verticalmente llevando los codos ligeramente por delante del plano frontal.',
  },
  {
    id: 'hyp_machine_lateral_raise',
    name: 'Elevaciones Laterales en Máquina',
    aliases: ['laterales en maquina', 'maquina de laterales', 'lateral raise machine'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoides Lateral',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Empuja contra las almohadillas desde los codos manteniendo resistencia constante todo el recorrido.',
  },
  {
    id: 'hyp_lean_away_cable_lateral',
    name: 'Elevación Lateral Inclinado en Polea',
    aliases: ['laterales inclinadas', 'lean away lateral raise', 'elevacion lateral egipcia'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoides Lateral',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Sujétate al poste e inclina el cuerpo lateralmente para maximizar tensión en el rango inicial.',
  },
  {
    id: 'hyp_cable_y_raise',
    name: 'Elevaciones en Y en Poleas',
    aliases: ['y raise', 'elevaciones en y', 'cable y raise'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoides Posterior / Trapecio Inferior',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Cruza los cables y eleva brazos formando una Y a 45° con escápulas estables.',
  },
  {
    id: 'hyp_upright_row_ez',
    name: 'Remo al Mentón (Barra Z / Polea)',
    aliases: ['remo al menton', 'remo al cuello', 'upright row'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoides Lateral / Trapecio',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Agarre amplio y sube solo hasta la altura del esternón superior protegiendo el manguito rotador.',
  },
  {
    id: 'hyp_front_raise_cable',
    name: 'Elevaciones Frontales en Polea / Mancuerna',
    aliases: ['elevaciones frontales', 'front raise', 'hombro frontal'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoides Anterior',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Eleva hasta la altura de los ojos con control excéntrico, sin balancear la zona lumbar.',
  },
  {
    id: 'hyp_rear_delt_cable',
    name: 'Pájaros en Polea Alta (Deltoides Posterior)',
    aliases: ['pajaros en polea', 'cruce posterior', 'rear delt cable fly'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoides Posterior',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Abre los brazos a 45° hacia atrás sin juntar en exceso las escápulas para aislar el deltoides posterior.',
  },
  {
    id: 'hyp_db_rear_delt_fly',
    name: 'Pájaros con Mancuernas en Banco Inclinado',
    aliases: ['pajaros mancuernas', 'rear delt fly', 'vuelos posteriores'],
    mode: 'hypertrophy',
    muscleGroup: 'Deltoides Posterior',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Torso apoyado en banco a 30°; barre hacia afuera pensando en alejar las mancuernas del cuerpo.',
  },
  // --- Bíceps & Antebrazo Expandido ---
  {
    id: 'hyp_ez_bar_curl',
    name: 'Curl de Bíceps con Barra Z',
    aliases: ['curl barra z', 'curl ez', 'curl biceps barra w'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps Braquial',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Agarre cómodo en ángulo natural reduciendo estrés en muñecas; codos fijos junto al torso.',
  },
  {
    id: 'hyp_db_alternating_curl',
    name: 'Curl Alterno con Mancuernas de Pie',
    aliases: ['curl con mancuernas', 'curl alterno', 'dumbbell curl', 'curl supino mancuernas'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps Braquial',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Supina progresivamente el antebrazo desde neutro hasta palma arriba en el primer tercio.',
  },
  {
    id: 'hyp_spider_curl',
    name: 'Curl Araña en Banco Inclinado (Spider Curl)',
    aliases: ['spider curl', 'curl arana', 'curl pecho apoyado'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps Braquial',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Pecho apoyado en el respaldo; brazos colgando verticalmente con picos de contracción altos.',
  },
  {
    id: 'hyp_concentration_curl',
    name: 'Curl Concentrado con Mancuerna',
    aliases: ['curl concentrado', 'concentration curl'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps (Pico)',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Tríceps apoyado firme en la cara interna del muslo; aisla totalmente el bíceps sin balanceo.',
  },
  {
    id: 'hyp_machine_preacher_curl',
    name: 'Curl Predicador en Máquina',
    aliases: ['predicador en maquina', 'maquina de biceps', 'biceps maquina', 'preacher machine'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps Braquial',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Alinea el eje de la máquina con tus codos y controla los primeros 10 cm desde extensión completa.',
  },
  {
    id: 'hyp_high_cable_bicep_curl',
    name: 'Curl de Bíceps Doble en Polea Alta (Hercules)',
    aliases: ['curl doble polea', 'curl hercules', 'high cable bicep curl'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps Braquial',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Hombros abducidos a 90°; lleva los puños detrás de las orejas manteniendo los codos altos.',
  },
  {
    id: 'hyp_cable_bar_curl',
    name: 'Curl de Bíceps en Polea Baja con Barra',
    aliases: ['curl en polea baja', 'cable bicep curl', 'curl polea'],
    mode: 'hypertrophy',
    muscleGroup: 'Bíceps Braquial',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Tensión continua en todo el recorrido; evita adelantar los hombros al final del movimiento.',
  },
  {
    id: 'hyp_reverse_curl_ez',
    name: 'Curl Prono (Invertido) con Barra Z',
    aliases: ['curl invertido', 'curl inverso', 'curl inverso con barra z', 'curl prono', 'reverse curl', 'antebrazo barra', 'curl de antebrazo con barra'],
    mode: 'hypertrophy',
    muscleGroup: 'Braquiorradial y Antebrazo',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Agarre prono (palmas hacia abajo) con muñecas neutras para sobrecargar el braquiorradial.',
  },
  {
    id: 'hyp_wrist_curl',
    name: 'Curl de Muñeca (Flexores de Antebrazo)',
    aliases: ['curl de muneca', 'antebrazos', 'wrist curl'],
    mode: 'hypertrophy',
    muscleGroup: 'Antebrazo (Flexores)',
    defaultRestSeconds: 60,
    biomechanicalCue: 'Antebrazos apoyados sobre banco o muslos; flexiona la muñeca en rango completo controlado.',
  },
  // --- Tríceps Expandido ---
  {
    id: 'hyp_triceps_rope_pushdown',
    name: 'Extensión de Tríceps en Polea con Cuerda',
    aliases: ['triceps con cuerda', 'polea cuerda triceps', 'rope pushdown', 'tricep rope pushdown', 'triceps rope pushdown', 'extension cuerda'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps (Cabeza Lateral)',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Separa los cabos de la cuerda junto a los muslos al bloquear para máxima contracción.',
  },
  {
    id: 'hyp_overhead_cable_triceps',
    name: 'Extensión de Tríceps Tras Nuca en Polea con Cuerda',
    aliases: ['extension tras nuca polea', 'overhead cable extension', 'overhead cable tricep extension', 'overhead cable triceps extension', 'triceps cabeza larga polea'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps (Cabeza Larga)',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Hombros en flexión elevada; estira profundamente la cabeza larga detrás de la cabeza.',
  },
  {
    id: 'hyp_dip_machine_triceps',
    name: 'Fondos en Máquina Sentado (Tríceps)',
    aliases: ['maquina de fondos', 'fondos en maquina', 'dip machine', 'seated dip'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps Braquial',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Torso erguido, codos pegados al cuerpo y empuja sin encoger los hombros.',
  },
  {
    id: 'hyp_cable_kickback',
    name: 'Patada de Tríceps en Polea Baja',
    aliases: ['patada de triceps', 'tricep kickback', 'patada de burro triceps'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps (Cabeza Larga)',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Brazo fijo paralelo al suelo; el perfil de resistencia en polea mantiene máxima tensión en acortamiento.',
  },
  {
    id: 'hyp_close_grip_bench_hyp',
    name: 'Press de Banca Agarre Cerrado (Hipertrofia)',
    aliases: ['press cerrado', 'banca cerrada triceps', 'close grip bench press'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps y Pectoral',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Manos separadas al ancho de los hombros (no juntas); codos rozando los costados al bajar.',
  },
  // --- Core / Abdomen Expandido ---
  {
    id: 'hyp_hanging_leg_raise',
    name: 'Elevaciones de Piernas Colgado en Barra',
    aliases: ['elevaciones de piernas', 'abdominales colgado', 'hanging leg raise', 'toes to bar'],
    mode: 'hypertrophy',
    muscleGroup: 'Recto Abdominal Inferior',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Enrosca la pelvis hacia arriba (retroversión pélvica) en lugar de solo flexionar la cadera.',
  },
  {
    id: 'hyp_ab_wheel_rollout',
    name: 'Rueda Abdominal (Ab Wheel Rollout)',
    aliases: ['rueda abdominal', 'ab wheel', 'rollout'],
    mode: 'hypertrophy',
    muscleGroup: 'Core / Recto Abdominal',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Mantén retroversión pélvica y abdominales en máxima tensión anti-extensión lumbar.',
  },
  {
    id: 'hyp_woodchopper_cable',
    name: 'Leñadores / Rotación de Tronco en Polea (Woodchopper)',
    aliases: ['woodchopper', 'cable woodchopper', 'lenadores polea', 'oblicuos en polea', 'rotacion de tronco en polea'],
    mode: 'hypertrophy',
    muscleGroup: 'Oblicuos y Core',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Rota desde la caja torácica manteniendo cadera estable y brazos semi-extendidos.',
  },
  {
    id: 'hyp_pallof_press',
    name: 'Pallof Press en Polea',
    aliases: ['pallof press', 'press pallof', 'antirrotacion polea'],
    mode: 'hypertrophy',
    muscleGroup: 'Core Antirrotacional / Oblicuos',
    defaultRestSeconds: 60,
    biomechanicalCue: 'Extiende los brazos frente al esternón resistiendo la rotación de la pelvis y el tronco.',
  },
  {
    id: 'hyp_side_plank',
    name: 'Plancha Lateral',
    aliases: ['plancha lateral', 'side plank', 'plancha oblicuos'],
    mode: 'hypertrophy',
    muscleGroup: 'Oblicuos / Core Lateral',
    defaultRestSeconds: 60,
    biomechanicalCue: 'Mantén cabeza, torso, cadera y tobillos alineados elevando la cadera sin colapsar el hombro.',
  },
  {
    id: 'hyp_good_morning',
    name: 'Good Morning (Buenos Días)',
    aliases: ['good morning', 'buenos dias', 'buenos dias con barra'],
    mode: 'hypertrophy',
    muscleGroup: 'Isquiosurales / Erectores / Glúteo',
    defaultRestSeconds: 150,
    biomechanicalCue: 'Bisagra de cadera estricta con rodillas semiflexionadas y columna neutra hasta estiramiento isquiosural.',
  },
  {
    id: 'hyp_thruster',
    name: 'Thrusters',
    aliases: ['thruster', 'thrusters', 'thrusters con barra', 'thrusters con mancuernas'],
    mode: 'hyrox',
    muscleGroup: 'Cuádriceps / Glúteo / Deltoides',
    defaultRestSeconds: 90,
    biomechanicalCue: 'Conecta la extensión explosiva de la sentadilla frontal directamente con el empuje vertical.',
  },
  {
    id: 'hyp_ghd_raise',
    name: 'Glute Ham Raise (GHD)',
    aliases: ['glute ham raise', 'ghd', 'glute ham raise ghd', 'ghr'],
    mode: 'hypertrophy',
    muscleGroup: 'Isquiosurales / Glúteos',
    defaultRestSeconds: 120,
    biomechanicalCue: 'Mantén la cadera alineada al extender y flexionar rodillas para máxima demanda isquiosural.',
  },
  {
    id: 'hyp_bench_dips',
    name: 'Fondos entre Bancos',
    aliases: ['fondos entre bancos', 'bench dips', 'dips en banco'],
    mode: 'hypertrophy',
    muscleGroup: 'Tríceps Braquial',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Baja con la espalda cerca del banco sin exagerar la extensión de hombro.',
  },
  {
    id: 'hyp_wrist_extension',
    name: 'Extensión de Muñeca (Antebrazo)',
    aliases: ['extension de muneca', 'extension de muneca con mancuerna', 'wrist extension', 'extensores antebrazo'],
    mode: 'hypertrophy',
    muscleGroup: 'Antebrazo (Extensores)',
    defaultRestSeconds: 60,
    biomechanicalCue: 'Apoya el antebrazo con la palma hacia abajo y eleva el dorso de la mano con control.',
  },
  {
    id: 'crd_battle_rope',
    name: 'Cuerda de Batalla (Battle Rope)',
    aliases: ['battle rope', 'battle ropes', 'cuerda battle rope', 'cuerda de batalla', 'cuerdas de batalla'],
    mode: 'hyrox',
    muscleGroup: 'Deltoides / Core / Antebrazo',
    defaultRestSeconds: 60,
    biomechanicalCue: 'Postura atlética semi-flexionada generando ondas potentes y continuas desde hombros y core.',
  },
  {
    id: 'hyp_ab_crunch_machine',
    name: 'Crunch Abdominal en Máquina',
    aliases: ['maquina de abdominales', 'ab crunch machine', 'crunch sentado maquina'],
    mode: 'hypertrophy',
    muscleGroup: 'Recto Abdominal',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Flexiona la columna dorsal hacia el ombligo, exhalando al contraer.',
  },
  {
    id: 'hyp_decline_situp',
    name: 'Crunch Abdominal en Banco Declinado con Disco',
    aliases: ['abdominales declinado', 'decline crunch', 'sit ups con peso'],
    mode: 'hypertrophy',
    muscleGroup: 'Recto Abdominal',
    defaultRestSeconds: 75,
    biomechanicalCue: 'Controla el descenso vértebra por vértebra sosteniendo el disco sobre el pecho o tras la nuca.',
  },

  // ===================== FUERZA (POWERLIFTING / STRENGTH) =====================
  {
    id: 'str_low_bar_squat',
    name: 'Sentadilla Barra Baja',
    aliases: ['sentadilla libre', 'back squat', 'sentadilla pesada', 'squat', 'sentadilla barra baja (low bar squat)', 'low bar squat'],
    mode: 'strength',
    muscleGroup: 'Pierna / Cadena Posterior',
    defaultRestSeconds: 240,
    biomechanicalCue: 'Presión abdominal 360° antes de bajar y empuje decidido al salir del hoyo.',
  },
  {
    id: 'str_high_bar_squat',
    name: 'Sentadilla Barra Alta',
    aliases: ['sentadilla olimpica', 'sentadilla barra alta', 'sentadilla barra alta (high bar squat)', 'high bar squat'],
    mode: 'strength',
    muscleGroup: 'Cuádriceps / Core',
    defaultRestSeconds: 210,
    biomechanicalCue: 'Torso erguido y rodillas pasando la punta del pie.',
  },
  {
    id: 'str_front_squat',
    name: 'Sentadilla Frontal con Barra',
    aliases: ['front squat', 'sentadilla delantera'],
    mode: 'strength',
    muscleGroup: 'Cuádriceps / Espalda Alta',
    defaultRestSeconds: 210,
    biomechanicalCue: 'Codos altos apuntando al frente durante todo el recorrido.',
  },
  {
    id: 'str_comp_bench_press',
    name: 'Press de Banca Competición',
    aliases: ['press banca fuerza', 'banca pausa', 'bench press powerlifting', 'press de banca competición (pausa 1s)', 'pausa 1s', 'banca competicion'],
    mode: 'strength',
    muscleGroup: 'Pectoral / Tríceps / Deltoide',
    defaultRestSeconds: 240,
    biomechanicalCue: 'Pausa inmóvil en el pecho y empuje explosivo con pies firmes en el suelo.',
  },
  {
    id: 'str_close_grip_bench',
    name: 'Press de Banca Agarre Cerrado',
    aliases: ['banca cerrada', 'close grip bench', 'press cerrado barra'],
    mode: 'strength',
    muscleGroup: 'Tríceps / Pectoral',
    defaultRestSeconds: 180,
    biomechanicalCue: 'Manos al ancho de los hombros para potenciar el bloqueo.',
  },
  {
    id: 'str_spoto_press',
    name: 'Spoto Press',
    aliases: ['banca spoto', 'press pausa aire', 'spoto press (pausa a 2cm del pecho)'],
    mode: 'strength',
    muscleGroup: 'Pectoral / Control',
    defaultRestSeconds: 210,
    biomechanicalCue: 'Frena a 2cm del esternón manteniendo tensión total 1.5s.',
  },
  {
    id: 'str_conv_deadlift',
    name: 'Peso Muerto Convencional',
    aliases: ['deadlift', 'peso muerto', 'pm convencional'],
    mode: 'strength',
    muscleGroup: 'Cadena Posterior Completa',
    defaultRestSeconds: 270,
    biomechanicalCue: 'Tensa la barra antes de despegar ("saca el slack") y empuja el piso.',
  },
  {
    id: 'str_sumo_deadlift',
    name: 'Peso Muerto Sumo',
    aliases: ['sumo deadlift', 'pm sumo'],
    mode: 'strength',
    muscleGroup: 'Aductores / Glúteo / Cuádriceps',
    defaultRestSeconds: 270,
    biomechanicalCue: 'Abre rodillas hacia afuera acercando la cadera a la barra.',
  },
  {
    id: 'str_paused_deadlift',
    name: 'Peso Muerto con Pausa',
    aliases: ['paused deadlift', 'peso muerto pausa rodilla'],
    mode: 'strength',
    muscleGroup: 'Cadena Posterior',
    defaultRestSeconds: 240,
    biomechanicalCue: 'Pausa 2s a mitad de tibia manteniendo la espalda neutra.',
  },
  {
    id: 'str_strict_ohp',
    name: 'Press Militar Estricto de Pie',
    aliases: ['press militar', 'ohp estricto', 'overhead press fuerza', 'militar pesado', 'press militar estricto de pie (ohp fuerza)'],
    mode: 'strength',
    muscleGroup: 'Hombros / Tríceps / Core',
    defaultRestSeconds: 210,
    biomechanicalCue: 'Glúteos apretados y mete la cabeza bajo la barra al pasar la frente.',
  },
  {
    id: 'str_push_press',
    name: 'Push Press Olímpico',
    aliases: ['press con impulso', 'empuje de fuerza'],
    mode: 'strength',
    muscleGroup: 'Potencia Hombros / Piernas',
    defaultRestSeconds: 180,
    biomechanicalCue: 'Flexión corta de rodillas y extensión explosiva.',
  },
  {
    id: 'str_weighted_pullup_heavy',
    name: 'Dominadas Lastradas Pesadas',
    aliases: ['dominadas con peso', 'weighted pullups', 'dominada fuerza', 'dominadas lastradas pesadas (1-5rm)'],
    mode: 'strength',
    muscleGroup: 'Dorsal / Bíceps',
    defaultRestSeconds: 210,
    biomechanicalCue: 'Desde brazos estirados hasta pasar la barbilla con limpieza.',
  },
  {
    id: 'str_weighted_dip_heavy',
    name: 'Fondos Lastrados Pesados',
    aliases: ['fondos con lastre', 'weighted dips', 'paralelas pesadas', 'fondos lastrados pesados (1-5rm)'],
    mode: 'strength',
    muscleGroup: 'Pectoral / Tríceps',
    defaultRestSeconds: 210,
    biomechanicalCue: 'Baja rompiendo los 90° en el codo y bloquea firme arriba.',
  },
  {
    id: 'str_rack_pulls',
    name: 'Rack Pulls',
    aliases: ['peso muerto parcial', 'jalon desde pines', 'rack pulls (bloqueo pesado)', 'bloqueo pesado'],
    mode: 'strength',
    muscleGroup: 'Trapecio / Erectores / Agarre',
    defaultRestSeconds: 210,
    biomechanicalCue: 'Barra bajo la rodilla; bloquea cadera sin echar la espalda atrás.',
  },
  {
    id: 'str_pause_squat',
    name: 'Sentadilla con Pausa',
    aliases: ['paused squat', 'sentadilla pausada', 'sentadilla con pausa (2s abajo)', 'pause squat'],
    mode: 'strength',
    muscleGroup: 'Cuádriceps / Core',
    defaultRestSeconds: 240,
    biomechanicalCue: 'Mantén el abdomen duro sin relajarte en el fondo.',
  },
  {
    id: 'str_barbell_row_heavy',
    name: 'Remo con Barra Pesado',
    aliases: ['remo fuerza', 'heavy row'],
    mode: 'strength',
    muscleGroup: 'Espalda Alta',
    defaultRestSeconds: 180,
    biomechanicalCue: 'Tracción explosiva hacia el abdomen.',
  },
  {
    id: 'str_safety_bar_squat',
    name: 'Sentadilla con Safety Squat Bar (SSB)',
    aliases: ['ssb squat', 'safety bar squat', 'sentadilla barra seguridad'],
    mode: 'strength',
    muscleGroup: 'Cuádriceps / Cadena Posterior',
    defaultRestSeconds: 240,
    biomechanicalCue: 'Empuja hacia arriba contra el acolchado cervical sin colapsar la espalda alta.',
  },
  {
    id: 'str_pin_squat',
    name: 'Pin Squat (Sentadilla desde Pines)',
    aliases: ['pin squat', 'sentadilla en pines'],
    mode: 'strength',
    muscleGroup: 'Cuádriceps / Glúteos',
    defaultRestSeconds: 240,
    biomechanicalCue: 'Asienta la barra muerta en los pines por 1s manteniendo tensión en core y arranca explosivo.',
  },
  {
    id: 'str_deficit_deadlift',
    name: 'Peso Muerto con Déficit',
    aliases: ['deficit deadlift', 'peso muerto deficit'],
    mode: 'strength',
    muscleGroup: 'Cadena Posterior',
    defaultRestSeconds: 240,
    biomechanicalCue: 'Desde plataforma de 3-5cm, maximiza el empuje de piernas en la salida del suelo.',
  },
  {
    id: 'str_board_press',
    name: 'Floor Press / Board Press con Barra',
    aliases: ['floor press', 'press en suelo', 'board press'],
    mode: 'strength',
    muscleGroup: 'Pectoral y Tríceps',
    defaultRestSeconds: 210,
    biomechanicalCue: 'Pausa breve con tríceps tocando el suelo para desarrollar fuerza máxima de bloqueo.',
  },
  {
    id: 'str_smith_bench_heavy',
    name: 'Press de Banca Pesado en Multipower (Smith)',
    aliases: ['press fuerza smith', 'banca pesada multipower'],
    mode: 'strength',
    muscleGroup: 'Pectoral y Tríceps',
    defaultRestSeconds: 180,
    biomechanicalCue: 'Trayectoria estrictamente vertical guiada con pausa en pecho para fuerza sin desequilibrio.',
  },
  {
    id: 'str_z_press',
    name: 'Z-Press con Barra (Sentado en el Suelo)',
    aliases: ['z press', 'press z barra'],
    mode: 'strength',
    muscleGroup: 'Deltoides y Core',
    defaultRestSeconds: 180,
    biomechanicalCue: 'Piernas extendidas en V sobre el suelo; cero impulso de piernas, pura fuerza estricta de empuje.',
  },

  // ===================== CALISTENIA =====================
  {
    id: 'cal_bar_muscle_up',
    name: 'Muscle-Up en Barra',
    aliases: ['muscle up', 'subida a barra', 'mu barra'],
    mode: 'calisthenics',
    muscleGroup: 'Potencia Tracción + Empuje',
    defaultRestSeconds: 180,
    calisthenicsSubType: 'dynamic',
    biomechanicalCue: 'Tracciona en curva rodeando la barra hacia la cadera.',
  },
  {
    id: 'cal_ring_muscle_up',
    name: 'Muscle-Up en Anillas',
    aliases: ['ring muscle up', 'mu anillas'],
    mode: 'calisthenics',
    muscleGroup: 'Anillas / Transición',
    defaultRestSeconds: 180,
    calisthenicsSubType: 'dynamic',
    biomechanicalCue: 'Agarre falso firme desde el inicio.',
  },
  {
    id: 'cal_strict_pullups',
    name: 'Dominadas Pronas Estrictas',
    aliases: ['dominadas', 'pull ups', 'pullups', 'barra fija'],
    mode: 'calisthenics',
    muscleGroup: 'Dorsal / Escápulas',
    defaultRestSeconds: 135,
    calisthenicsSubType: 'dynamic',
    biomechanicalCue: 'Cuerpo en línea firme llevando el pecho a la barra.',
  },
  {
    id: 'cal_chin_ups',
    name: 'Dominadas Supinas',
    aliases: ['dominadas biceps', 'chinups', 'chin ups', 'supinas', 'dominadas supinas (chin-ups)', 'chin-ups'],
    mode: 'calisthenics',
    muscleGroup: 'Bíceps / Dorsal',
    defaultRestSeconds: 135,
    calisthenicsSubType: 'dynamic',
    biomechanicalCue: 'Palmas hacia ti; rango completo desde abajo.',
  },
  {
    id: 'cal_parallel_dips',
    name: 'Fondos en Paralelas',
    aliases: ['fondos', 'dips', 'paralelas', 'fondos en paralelas (dips)'],
    mode: 'calisthenics',
    muscleGroup: 'Pectoral / Tríceps',
    defaultRestSeconds: 120,
    calisthenicsSubType: 'dynamic',
    biomechanicalCue: 'Bloquea codos arriba deprimiendo hombros.',
  },
  {
    id: 'cal_ring_dips',
    name: 'Fondos en Anillas',
    aliases: ['ring dips', 'anillas fondos', 'fondos en anillas (rto)', 'rto'],
    mode: 'calisthenics',
    muscleGroup: 'Pectoral / Estabilizadores',
    defaultRestSeconds: 150,
    calisthenicsSubType: 'dynamic',
    biomechanicalCue: 'Rota las anillas 45° hacia afuera al terminar cada subida.',
  },
  {
    id: 'cal_hspu',
    name: 'Handstand Push-Ups',
    aliases: ['hspu', 'flexiones vertical', 'flexiones parado de manos', 'handstand push-ups (flexiones en pino)', 'flexiones en pino'],
    mode: 'calisthenics',
    muscleGroup: 'Hombros / Equilibrio',
    defaultRestSeconds: 150,
    calisthenicsSubType: 'dynamic',
    biomechanicalCue: 'La cabeza baja adelante de las manos formando un triángulo.',
  },
  {
    id: 'cal_pseudo_planche_pushup',
    name: 'Pseudo Planche Push-Ups',
    aliases: ['flexiones plancha', 'pppu', 'lagartijas planche'],
    mode: 'calisthenics',
    muscleGroup: 'Deltoide Anterior',
    defaultRestSeconds: 135,
    calisthenicsSubType: 'dynamic',
    biomechanicalCue: 'Adelanta hombros respecto a muñecas y empuja escápulas al techo.',
  },
  {
    id: 'cal_pistol_squat',
    name: 'Pistol Squat',
    aliases: ['sentadilla una pierna', 'pistol', 'pistol squat (sentadilla a 1 pierna)', 'sentadilla a 1 pierna'],
    mode: 'calisthenics',
    muscleGroup: 'Pierna Unilateral',
    defaultRestSeconds: 120,
    calisthenicsSubType: 'dynamic',
    biomechanicalCue: 'Baja en 3 segundos controlando la rodilla.',
  },
  {
    id: 'cal_dragon_flag_dyn',
    name: 'Dragon Flag',
    aliases: ['bandera dragon', 'abdomen bruce lee'],
    mode: 'calisthenics',
    muscleGroup: 'Core Completo',
    defaultRestSeconds: 135,
    calisthenicsSubType: 'dynamic',
    biomechanicalCue: 'Cuerpo recto desde hombros hasta pies sin doblar la cadera.',
  },
  {
    id: 'cal_front_lever_iso',
    name: 'Front Lever',
    aliases: ['front lever', 'plancha frontal dorsal', 'front lever (isométrico)', 'front lever isometrico'],
    mode: 'calisthenics',
    muscleGroup: 'Dorsal / Core',
    defaultRestSeconds: 180,
    calisthenicsSubType: 'isometric',
    biomechanicalCue: 'Codos bloqueados y depresión escapular máxima.',
  },
  {
    id: 'cal_planche_iso',
    name: 'Planche',
    aliases: ['full planche', 'straddle planche', 'tuck planche', 'plancha calistenia', 'planche (plancha isométrica)', 'plancha isometrica'],
    mode: 'calisthenics',
    muscleGroup: 'Deltoide Anterior / Serrato',
    defaultRestSeconds: 180,
    calisthenicsSubType: 'isometric',
    biomechanicalCue: 'Codos rectos al 100% y máxima protracción escapular.',
  },
  {
    id: 'cal_back_lever_iso',
    name: 'Back Lever',
    aliases: ['back lever', 'back lever (isométrico)', 'back lever isometrico'],
    mode: 'calisthenics',
    muscleGroup: 'Deltoide / Bíceps / Core',
    defaultRestSeconds: 150,
    calisthenicsSubType: 'isometric',
    biomechanicalCue: 'Glúteos apretados manteniendo línea horizontal.',
  },
  {
    id: 'cal_lsit_iso',
    name: 'L-Sit',
    aliases: ['escuadra', 'l sit', 'abdomen paralelas', 'l-sit / v-sit (isométrico)', 'v-sit', 'l-sit'],
    mode: 'calisthenics',
    muscleGroup: 'Core / Tríceps / Psoas',
    defaultRestSeconds: 120,
    calisthenicsSubType: 'isometric',
    biomechanicalCue: 'Aleja los hombros de las orejas empujando fuerte hacia abajo.',
  },
  {
    id: 'cal_handstand_iso',
    name: 'Handstand Libre',
    aliases: ['pino', 'parado de manos', 'vertical', 'handstand libre (pino / parada de manos)', 'parada de manos'],
    mode: 'calisthenics',
    muscleGroup: 'Equilibrio / Hombros',
    defaultRestSeconds: 90,
    calisthenicsSubType: 'isometric',
    biomechanicalCue: 'Equilibra presionando el suelo con las yemas de los dedos.',
  },
  {
    id: 'cal_human_flag_iso',
    name: 'Bandera Humana',
    aliases: ['bandera', 'human flag', 'bandera humana / human flag'],
    mode: 'calisthenics',
    muscleGroup: 'Oblicuos / Hombros',
    defaultRestSeconds: 150,
    calisthenicsSubType: 'isometric',
    biomechanicalCue: 'El brazo de abajo empuja recto y el de arriba tracciona.',
  },

  // ===================== HYROX =====================
  {
    id: 'hyx_1000m_run',
    name: '1000m Run',
    aliases: ['1km hyrox', 'carrera hyrox', 'run 1000', '1000m run (carrera comprometida)', 'carrera comprometida'],
    mode: 'hyrox',
    muscleGroup: 'Aeróbico Híbrido',
    defaultRestSeconds: 30,
    hyroxDefault: { station: '1000m Run', distanceMeters: 1000, reps: 0, implementWeightKg: 0 },
  },
  {
    id: 'hyx_skierg_1000',
    name: 'SkiErg 1000m',
    aliases: ['ski erg', 'esqui 1000m'],
    mode: 'hyrox',
    muscleGroup: 'Dorsal / Core / Aeróbico',
    defaultRestSeconds: 45,
    hyroxDefault: { station: 'SkiErg', distanceMeters: 1000, reps: 0, implementWeightKg: 0 },
  },
  {
    id: 'hyx_sled_push_50',
    name: 'Sled Push 50m',
    aliases: ['trineo empuje', 'empuje trineo', 'sled push', 'sled push 50m (empuje de trineo)', 'empuje de trineo'],
    mode: 'hyrox',
    muscleGroup: 'Cuádriceps / Potencia',
    defaultRestSeconds: 60,
    hyroxDefault: { station: 'Sled Push', distanceMeters: 50, reps: 0, implementWeightKg: 152 },
  },
  {
    id: 'hyx_sled_pull_50',
    name: 'Sled Pull 50m',
    aliases: ['trineo tiron', 'jalar trineo', 'sled pull', 'sled pull 50m (arrastre de trineo)', 'arrastre de trineo'],
    mode: 'hyrox',
    muscleGroup: 'Cadena Posterior / Agarre',
    defaultRestSeconds: 60,
    hyroxDefault: { station: 'Sled Pull', distanceMeters: 50, reps: 0, implementWeightKg: 103 },
  },
  {
    id: 'hyx_burpee_broad_jumps_80',
    name: 'Burpee Broad Jumps 80m',
    aliases: ['burpees salto largo', 'burpees hyrox'],
    mode: 'hyrox',
    muscleGroup: 'Capacidad Anaeróbica',
    defaultRestSeconds: 60,
    hyroxDefault: { station: 'Burpee Broad Jumps', distanceMeters: 80, reps: 0, implementWeightKg: 0 },
  },
  {
    id: 'hyx_row_1000',
    name: 'Row 1000m',
    aliases: ['remo 1000m', 'rowing hyrox', 'concept 2', 'row 1000m (remo concept2)', 'remo concept2'],
    mode: 'hyrox',
    muscleGroup: 'Cadena Posterior / Aeróbico',
    defaultRestSeconds: 45,
    hyroxDefault: { station: 'Rowing', distanceMeters: 1000, reps: 0, implementWeightKg: 0 },
  },
  {
    id: 'hyx_farmers_carry_200',
    name: 'Farmers Carry 200m',
    aliases: ['paseo granjero', 'caminata granjero', 'caminata de granjero', 'caminata del granjero', 'caminata del granjero con mancuernas', 'caminata pesas', 'farmers walk', 'farmers carry', 'farmers carry 200m (paseo del granjero)', 'paseo del granjero'],
    mode: 'hyrox',
    muscleGroup: 'Agarre / Trapecio / Core',
    defaultRestSeconds: 45,
    hyroxDefault: { station: 'Farmers Carry', distanceMeters: 200, reps: 0, implementWeightKg: 48 },
  },
  {
    id: 'hyx_sandbag_lunges_100',
    name: 'Sandbag Lunges 100m',
    aliases: ['estocadas saco', 'lunges hyrox', 'sandbag lunges 100m (zancadas con saco)', 'zancadas con saco'],
    mode: 'hyrox',
    muscleGroup: 'Glúteo / Cuádriceps',
    defaultRestSeconds: 60,
    hyroxDefault: { station: 'Sandbag Lunges', distanceMeters: 100, reps: 0, implementWeightKg: 20 },
  },
  {
    id: 'hyx_wall_balls_100',
    name: 'Wall Balls 100',
    aliases: ['balon pared', 'lanzamiento balon', 'wallballs', 'wall balls (100 lanzamientos)', '100 lanzamientos'],
    mode: 'hyrox',
    muscleGroup: 'Piernas / Hombros',
    defaultRestSeconds: 60,
    hyroxDefault: { station: 'Wall Balls', distanceMeters: 0, reps: 100, implementWeightKg: 6 },
  },

  // ===================== CARDIO POLIMÓRFICO =====================
  {
    id: 'crd_jr_freestyle',
    name: 'Salto de Cuerda Libre',
    aliases: ['comba', 'saltar la cuerda', 'cuerda basico', 'jump rope', 'soga', 'salto de cuerda (velocidad / libre)', 'cuerda velocidad'],
    mode: 'cardio',
    cardioDiscipline: 'jumprope',
    muscleGroup: 'Pantorrilla / Reactividad',
    defaultRestSeconds: 45,
  },
  {
    id: 'crd_jr_double_unders',
    name: 'Salto de Cuerda Double Unders',
    aliases: ['saltos dobles', 'double unders', 'comba doble', 'salto de cuerda (double unders / dobles)', 'dobles cuerda'],
    mode: 'cardio',
    cardioDiscipline: 'jumprope',
    muscleGroup: 'Potencia Elástica Aquiles',
    defaultRestSeconds: 60,
  },
  {
    id: 'crd_jr_boxer_step',
    name: 'Salto de Cuerda Boxer Step',
    aliases: ['paso boxeador', 'cuerda boxeo', 'salto de cuerda (boxer step)', 'boxer step'],
    mode: 'cardio',
    cardioDiscipline: 'jumprope',
    muscleGroup: 'Resistencia Aeróbica',
    defaultRestSeconds: 45,
  },
  {
    id: 'crd_jr_tabata_hiit',
    name: 'Salto de Cuerda Tabata',
    aliases: ['cuerda intervalos', 'hiit comba', 'salto de cuerda (tabata hiit)', 'tabata hiit cuerda'],
    mode: 'cardio',
    cardioDiscipline: 'jumprope',
    muscleGroup: 'VO2 Max',
    defaultRestSeconds: 30,
  },
  {
    id: 'crd_run_zone2',
    name: 'Trote Continuo Zona 2',
    aliases: ['correr', 'running suave', 'trotar', 'fondo aerobico'],
    mode: 'cardio',
    cardioDiscipline: 'running',
    muscleGroup: 'Base Aeróbica Mitocondrial',
    defaultRestSeconds: 0,
  },
  {
    id: 'crd_run_intervals_400',
    name: 'Running Series de 400m',
    aliases: ['sprints 400', 'pasadas pista', 'series velocidad', 'running series de 400m (vo2 max)', 'vo2 max series'],
    mode: 'cardio',
    cardioDiscipline: 'running',
    muscleGroup: 'Potencia Aeróbica',
    defaultRestSeconds: 90,
  },
  {
    id: 'crd_run_tempo',
    name: 'Tempo Run',
    aliases: ['carrera umbral', 'ritmo controlado', 'tempo run (ritmo de umbral)', 'ritmo de umbral'],
    mode: 'cardio',
    cardioDiscipline: 'running',
    muscleGroup: 'Umbral de Lactato',
    defaultRestSeconds: 60,
  },
  {
    id: 'crd_run_incline_treadmill',
    name: 'Caminadora con Inclinación',
    aliases: ['cinta correr', 'caminata inclinada', 'caminar en cinta inclinada', 'caminar cinta inclinada', 'treadmill', 'incline treadmill walk', 'caminadora / cinta con inclinación', 'cinta con inclinacion'],
    mode: 'cardio',
    cardioDiscipline: 'running',
    muscleGroup: 'Cardio Bajo Impacto',
    defaultRestSeconds: 60,
  },
  {
    id: 'crd_swim_100_free',
    name: 'Natación Series 100m Crol',
    aliases: ['nadar crol', 'piscina libre', 'swimming'],
    mode: 'cardio',
    cardioDiscipline: 'swimming',
    muscleGroup: 'Capacidad Pulmonar / Dorsal',
    defaultRestSeconds: 30,
  },
  {
    id: 'crd_swim_continuous_free',
    name: 'Natación Continua Libre',
    aliases: ['nado continuo', 'pileta'],
    mode: 'cardio',
    cardioDiscipline: 'swimming',
    muscleGroup: 'Aeróbico Sin Impacto',
    defaultRestSeconds: 45,
  },
  {
    id: 'crd_swim_breaststroke',
    name: 'Natación Pecho',
    aliases: ['nado pecho', 'braza', 'natación pecho / braza', 'natacion braza'],
    mode: 'cardio',
    cardioDiscipline: 'swimming',
    muscleGroup: 'Pectoral / Aductores',
    defaultRestSeconds: 30,
  },
  {
    id: 'crd_cyc_zone2_erg',
    name: 'Bicicleta Estática Zona 2',
    aliases: ['bici fija', 'spinning', 'ciclo indoor', 'bicicleta estática / ciclismo zona 2', 'ciclismo zona 2'],
    mode: 'cardio',
    cardioDiscipline: 'cycling',
    muscleGroup: 'Cuádriceps / Base Aeróbica',
    defaultRestSeconds: 0,
  },
  {
    id: 'crd_cyc_watt_sprints',
    name: 'Sprints en AirBike',
    aliases: ['airbike', 'assault bike', 'echo bike', 'bici sprints', 'sprints en airbike / assault bike'],
    mode: 'cardio',
    cardioDiscipline: 'cycling',
    muscleGroup: 'Potencia Anaeróbica',
    defaultRestSeconds: 90,
  },
  {
    id: 'crd_cyc_stairmaster',
    name: 'Escaladora StairMaster',
    aliases: ['escalera infinita', 'stairmaster', 'escaladora / stairmaster'],
    mode: 'cardio',
    cardioDiscipline: 'cycling',
    muscleGroup: 'Glúteo / Cardio',
    defaultRestSeconds: 0,
  },
];

/**
 * Strips accents/diacritics, punctuation and normalizes whitespace.
 */
export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Character bigram Dice similarity (0..1) so typos like "rompe cabesa" or "pres frances" still match accurately.
 */
function diceSimilarity(a: string, b: string): number {
  const s1 = a.replace(/\s+/g, '');
  const s2 = b.replace(/\s+/g, '');
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;
  if (s1.length < 2 || s2.length < 2) return 0;

  const bigrams1 = new Map<string, number>();
  for (let i = 0; i < s1.length - 1; i++) {
    const bg = s1.slice(i, i + 2);
    bigrams1.set(bg, (bigrams1.get(bg) ?? 0) + 1);
  }

  let intersection = 0;
  for (let i = 0; i < s2.length - 1; i++) {
    const bg = s2.slice(i, i + 2);
    const count = bigrams1.get(bg) ?? 0;
    if (count > 0) {
      bigrams1.set(bg, count - 1);
      intersection += 1;
    }
  }

  return (2 * intersection) / (s1.length - 1 + (s2.length - 1));
}

export interface SmartSearchMatch {
  item: ExerciseCatalogItem;
  score: number;
  rawScore: number;
  matchedAlias?: string;
  isCrossMode: boolean;
}

/**
 * Stopwords and generic equipment/posture tokens that MUST NEVER trigger a solo match
 * against an unrelated exercise (e.g., "maquina" alone must never hijack "Abducción de cadera en máquina"
 * into "Pájaros en Máquina").
 */
const SEARCH_STOPWORDS = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'en',
  'con',
  'sin',
  'por',
  'para',
  'al',
  'un',
  'una',
  'y',
  'o',
  'on',
  'in',
  'of',
  'to',
  'at',
]);

const GENERIC_MODIFIER_TOKENS = new Set([
  'maquina',
  'machine',
  'mancuerna',
  'mancuernas',
  'dumbbell',
  'dumbbells',
  'db',
  'barra',
  'barbell',
  'bar',
  'ez',
  'polea',
  'poleas',
  'cable',
  'cables',
  'smith',
  'multipower',
  'banco',
  'bench',
  'sentado',
  'sentada',
  'seated',
  'pie',
  'parado',
  'standing',
  'tumbado',
  'tumbada',
  'acostado',
  'acostada',
  'lying',
  'inclinado',
  'inclinada',
  'incline',
  'declinado',
  'declinada',
  'decline',
  'plano',
  'plana',
  'flat',
  'agarre',
  'grip',
  'neutro',
  'prono',
  'supino',
  'ancho',
  'cerrado',
  'estrecho',
  'unilateral',
  'bilateral',
  'single',
  'arm',
  'alto',
  'alta',
  'bajo',
  'baja',
  'high',
  'low',
  'libre',
  'peso',
  'disco',
  'cuerda',
  'rope',
  'lateral',
  'laterales',
  'frontal',
  'frontales',
  'posterior',
  'posteriores',
  'extension',
  'extensiones',
  'elevacion',
  'elevaciones',
  'raise',
  'raises',
  'curl',
  'press',
  'cadera',
  'pierna',
  'piernas',
  'brazo',
  'brazos',
  'lastrada',
  'lastradas',
  'lastrado',
  'lastrados',
  'weighted',
  '45',
  '30',
  '90',
]);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWordMatch(haystackNorm: string, needleNorm: string): boolean {
  if (!needleNorm) return false;
  return new RegExp(`(?:^|\\s)${escapeRegExp(needleNorm)}(?:\\s|$)`).test(haystackNorm);
}

/**
 * Smart semantic + fuzzy search across the full catalog.
 * - Filters Spanish/English stopwords ("de", "en", "con", "on") and prevents generic modifiers
 *   ("maquina", "mancuernas", "barra", "curl", "lateral") from falsely matching unrelated movements.
 * - Separates raw match quality (`rawScore`) from mode weighting (`score`) so classifiers never
 *   mistake a weak same-mode overlap for a 100% canonical match.
 */
export function smartSearchExercises(
  catalog: ExerciseCatalogItem[],
  activeMode: TrainingMode,
  rawQuery: string,
  cardioDiscipline?: CardioDiscipline
): SmartSearchMatch[] {
  const qNorm = normalizeSearchText(rawQuery);
  const qCompact = qNorm.replace(/\s+/g, '');
  const qWordsAll = qNorm ? qNorm.split(' ').filter(Boolean) : [];
  const qTokens = qWordsAll.filter((t) => t.length >= 2 && !SEARCH_STOPWORDS.has(t));
  const effectiveTokens = qTokens.length > 0 ? qTokens : qWordsAll.filter((t) => t.length >= 2);
  const coreTokens = effectiveTokens.filter((t) => !GENERIC_MODIFIER_TOKENS.has(t));
  const qWordSet = new Set(qWordsAll);

  // Default browsing when query is empty: show active mode exercises cleanly
  if (!qNorm) {
    return catalog
      .filter((item) => {
        if (item.mode !== activeMode) return false;
        if (activeMode === 'cardio' && cardioDiscipline && item.cardioDiscipline !== cardioDiscipline) {
          return false;
        }
        return true;
      })
      .slice(0, 30)
      .map((item) => ({ item, score: 100, rawScore: 100, isCrossMode: false }));
  }

  const scored: SmartSearchMatch[] = [];

  for (const item of catalog) {
    const isSameMode = item.mode === activeMode;
    const isSameDiscipline =
      activeMode !== 'cardio' || !cardioDiscipline || item.cardioDiscipline === cardioDiscipline;

    const nameNorm = normalizeSearchText(item.name);
    const nameCompact = nameNorm.replace(/\s+/g, '');
    const muscleNorm = normalizeSearchText(item.muscleGroup);
    const nameWords = nameNorm.split(' ').filter((w) => !SEARCH_STOPWORDS.has(w) && w.length >= 1);
    const muscleWords = muscleNorm.split(' ').filter((w) => !SEARCH_STOPWORDS.has(w) && w.length >= 2);
    const combinedWords = [...nameWords, ...muscleWords];

    let bestScore = 0;
    let matchedAlias: string | undefined;

    // 1. Direct name matching
    if (nameNorm === qNorm || nameCompact === qCompact) {
      bestScore = 120;
    } else if (nameNorm.startsWith(qNorm) && qWordsAll.length >= 2) {
      bestScore = 104;
    } else if (nameNorm.startsWith(qNorm) && qCompact.length >= 4) {
      bestScore = 90;
    } else if (qCompact.length >= 4 && (nameNorm.includes(qNorm) || nameCompact.includes(qCompact))) {
      bestScore = 92;
    }

    // 2. Token coverage on name (+ muscle as weak tie-breaker) using whole-word / prefix match
    if (effectiveTokens.length > 0) {
      const nameMatched = effectiveTokens.filter((tok) =>
        nameWords.some((w) => w === tok || (tok.length >= 4 && w.length >= 4 && w.startsWith(tok)))
      ).length;
      const combinedMatched = effectiveTokens.filter((tok) =>
        combinedWords.some((w) => w === tok || (tok.length >= 4 && w.length >= 4 && w.startsWith(tok)))
      ).length;

      // Require that every non-generic core word appears in the exercise name to award high coverage
      const coreMatchedInName =
        coreTokens.length === 0
          ? nameMatched
          : coreTokens.filter((tok) =>
              nameWords.some((w) => w === tok || (tok.length >= 4 && w.length >= 4 && w.startsWith(tok)))
            ).length;

      if (nameMatched === effectiveTokens.length && effectiveTokens.length >= 1) {
        bestScore = Math.max(bestScore, effectiveTokens.length >= 2 ? 96 : 86);
      } else if (combinedMatched === effectiveTokens.length && effectiveTokens.length >= 2 && coreMatchedInName === coreTokens.length) {
        bestScore = Math.max(bestScore, 88);
      } else if (coreTokens.length > 0 && coreMatchedInName === coreTokens.length && nameMatched / effectiveTokens.length >= 0.65) {
        bestScore = Math.max(bestScore, Math.round(68 + (nameMatched / effectiveTokens.length) * 18));
      } else if (combinedMatched > 0 && coreMatchedInName > 0) {
        // Partial match: capped below auto-canonical threshold so UI can show suggestion without hijacking
        bestScore = Math.max(bestScore, Math.round((combinedMatched / effectiveTokens.length) * 60));
      }
    }

    // 3. Alias / Synonym matching (strict word-boundary & token coverage guard)
    if (item.aliases?.length) {
      for (const alias of item.aliases) {
        const aNorm = normalizeSearchText(alias);
        const aCompact = aNorm.replace(/\s+/g, '');
        const aWords = aNorm.split(' ').filter((w) => !SEARCH_STOPWORDS.has(w) && w.length >= 1);
        const aCoreWords = aWords.filter((w) => w.length >= 2 && !GENERIC_MODIFIER_TOKENS.has(w));

        let aliasScore = 0;
        if (aNorm === qNorm || aCompact === qCompact) {
          aliasScore = 115;
        } else if (
          qCompact.length >= 4 &&
          qWordsAll.length <= aWords.length + 1 &&
          (aNorm.includes(qNorm) || aCompact.includes(qCompact)) &&
          Math.abs(aCompact.length - qCompact.length) <= Math.max(6, Math.round(qCompact.length * 0.6))
        ) {
          aliasScore = 94;
        } else if (
          aNorm.length >= 4 &&
          aWords.length >= 2 &&
          hasWordMatch(qNorm, aNorm)
        ) {
          // Only give high score when the alias covers most of the user's query tokens (prevents "bench press" overriding "incline dumbbell bench press")
          const aliasCoverage = aWords.length / Math.max(1, effectiveTokens.length);
          if (aliasCoverage >= 0.72) {
            aliasScore = 95;
          } else if (aliasCoverage >= 0.45) {
            aliasScore = 76;
          }
        } else if (
          effectiveTokens.length > 0 &&
          aWords.length > 0 &&
          effectiveTokens.every((t) =>
            aWords.some((aw) => aw === t || (t.length >= 4 && aw.length >= 4 && aw.startsWith(t)))
          )
        ) {
          aliasScore = 92;
        } else if (aNorm.length >= 2 && aNorm.length <= 3 && qWordSet.has(aNorm) && effectiveTokens.length <= 2) {
          aliasScore = 88;
        } else if (
          qCompact.length >= 6 &&
          aCompact.length >= 6 &&
          Math.abs(qCompact.length - aCompact.length) <= 4 &&
          Math.abs(effectiveTokens.length - aWords.length) <= 1
        ) {
          // Require shared core token similarity so "remosent" != "remosentado" and "abduccion" != "aduccion"
          const sharedPrefixOk =
            aCoreWords.length === 0 ||
            coreTokens.length === 0 ||
            coreTokens.every((ct) =>
              aCoreWords.some((ac) => ct === ac || (ct.length >= 5 && ac.length >= 5 && diceSimilarity(ct, ac) >= 0.85 && ct.slice(0, 2) === ac.slice(0, 2)))
            );
          if (sharedPrefixOk) {
            const sim = diceSimilarity(qCompact, aCompact);
            if (sim >= 0.8) {
              aliasScore = Math.round(sim * 95);
            }
          }
        }

        if (aliasScore > bestScore) {
          bestScore = aliasScore;
          if (!nameNorm.includes(qNorm)) {
            matchedAlias = alias;
          }
        }
      }
    }

    // 4. Fuzzy typo tolerance against FULL exercise name (requires high overall coverage — never 1 word out of 3!)
    if (bestScore < 70 && qCompact.length >= 5) {
      const nameSim = diceSimilarity(qCompact, nameCompact);
      if (nameSim >= 0.72 && Math.abs(effectiveTokens.length - nameWords.length) <= 1) {
        bestScore = Math.max(bestScore, Math.round(nameSim * 88));
      } else if (effectiveTokens.length >= 2 && coreTokens.length > 0) {
        let fuzzyMatched = 0;
        let coreFuzzyMatched = 0;
        for (const tok of effectiveTokens) {
          if (tok.length < 4) continue;
          const isMatch = nameWords.some(
            (word) =>
              word.length >= 4 &&
              (word === tok || (tok.slice(0, 2) === word.slice(0, 2) && diceSimilarity(tok, word) >= 0.82))
          );
          if (isMatch) {
            fuzzyMatched++;
            if (!GENERIC_MODIFIER_TOKENS.has(tok)) coreFuzzyMatched++;
          }
        }
        const ratio = fuzzyMatched / effectiveTokens.length;
        if (coreFuzzyMatched === coreTokens.length && ratio >= 0.75) {
          bestScore = Math.max(bestScore, Math.round(ratio * 82));
        }
      }
    }

    // Mode relevance weighting (applied ONLY to ranking score, NEVER overwriting rawScore!)
    if (bestScore >= 52) {
      let finalScore = bestScore;
      if (isSameMode && isSameDiscipline) {
        finalScore += 18;
      } else if (isSameMode) {
        finalScore += 8;
      } else if (bestScore < 72) {
        continue;
      } else {
        finalScore -= 6;
      }

      scored.push({
        item,
        score: finalScore,
        rawScore: Math.min(100, bestScore),
        matchedAlias,
        isCrossMode: !isSameMode,
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, 25);
}

export interface GhostPerformance {
  dateIso: string;
  summaryLine: string;
  lastExercise: WorkoutExercise;
}

export function getLastExerciseGhost(
  sessions: WorkoutSession[],
  catalogId: string,
  exerciseName: string
): GhostPerformance | null {
  const normalizedTarget = normalizeSearchText(exerciseName);
  const sorted = [...sessions].sort(
    (a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime()
  );

  for (const session of sorted) {
    for (const block of session.blocks) {
      for (const ex of block.exercises) {
        const matchesId = ex.catalogId === catalogId;
        const matchesName = normalizeSearchText(ex.name) === normalizedTarget;
        if (!matchesId && !matchesName) continue;

        const summary = summarizeExerciseLastPerformance(ex);
        if (summary) {
          return {
            dateIso: session.dateIso,
            summaryLine: summary,
            lastExercise: ex,
          };
        }
      }
    }
  }
  return null;
}

export function summarizeExerciseLastPerformance(ex: WorkoutExercise): string | null {
  if (ex.mode === 'hypertrophy' && ex.hypertrophySets?.length) {
    const effective = ex.hypertrophySets.filter((s) => s.setType !== 'Calentamiento');
    const pool = effective.length ? effective : ex.hypertrophySets;
    const best = [...pool].sort(
      (a, b) => b.weightKg * (1 + b.reps / 30) - a.weightKg * (1 + a.reps / 30)
    )[0];
    if (!best) return null;
    return `${best.weightKg}kg × ${best.reps} reps @ RIR ${best.rir}`;
  }

  if (ex.mode === 'strength' && ex.strengthSets?.length) {
    const best = [...ex.strengthSets].sort(
      (a, b) => b.weightKg * (1 + b.reps / 30) - a.weightKg * (1 + a.reps / 30)
    )[0];
    if (!best) return null;
    return `${best.weightKg}kg × ${best.reps} reps @ RPE ${best.rpe}`;
  }

  if (ex.mode === 'calisthenics') {
    if (ex.calisthenicsSubType === 'isometric' && ex.calisthenicsIsometricSets?.length) {
      const best = [...ex.calisthenicsIsometricSets].sort(
        (a, b) => b.actualSeconds - a.actualSeconds
      )[0];
      if (!best) return null;
      const weightTag = best.addedWeightKg > 0 ? ` (+${best.addedWeightKg}kg)` : '';
      return `${best.progression} · ${best.actualSeconds}s${weightTag}`;
    }
    if (ex.calisthenicsDynamicSets?.length) {
      const best = [...ex.calisthenicsDynamicSets].sort((a, b) => b.reps - a.reps)[0];
      if (!best) return null;
      const weightTag =
        best.addedWeightKg > 0
          ? `+${best.addedWeightKg}kg × `
          : best.addedWeightKg < 0
            ? `${best.addedWeightKg}kg asist. × `
            : '';
      return `${best.variation}: ${weightTag}${best.reps} reps @ RIR ${best.rir}`;
    }
  }

  if (ex.mode === 'hyrox' && ex.hyroxSets?.length) {
    const best = ex.hyroxSets[0];
    if (!best) return null;
    const metric = best.distanceMeters > 0 ? `${best.distanceMeters}m` : `${best.reps} reps`;
    return `${best.station} (${metric}) · ${formatMmSs(best.splitSeconds)}`;
  }

  if (ex.mode === 'cardio') {
    if (ex.cardioDiscipline === 'jumprope' && ex.jumpRopeSets?.length) {
      const best = [...ex.jumpRopeSets].sort(
        (a, b) =>
          calculateJumpRopeRpm(b.jumps, b.durationSeconds) -
          calculateJumpRopeRpm(a.jumps, a.durationSeconds)
      )[0];
      if (!best) return null;
      const rpm = calculateJumpRopeRpm(best.jumps, best.durationSeconds);
      return `${best.jumps} saltos en ${formatMmSs(best.durationSeconds)} (${rpm} RPM)`;
    }
    if (ex.cardioDiscipline === 'running' && ex.runningSets?.length) {
      const best = ex.runningSets[0];
      if (!best) return null;
      const pace = calculateRunningPaceSecPerKm(best.distanceMeters, best.durationSeconds);
      return `${best.distanceMeters}m en ${formatMmSs(best.durationSeconds)} (${formatMmSs(pace)}/km)`;
    }
    if (ex.cardioDiscipline === 'swimming' && ex.swimmingSets?.length) {
      const best = ex.swimmingSets[0];
      if (!best) return null;
      const dist = best.poolLengthMeters * best.laps;
      const pace = calculateSwimPaceSecPer100m(dist, best.durationSeconds);
      return `${dist}m ${best.stroke} (${formatMmSs(pace)}/100m)`;
    }
    if (ex.cardioDiscipline === 'cycling' && ex.cyclingSets?.length) {
      const best = ex.cyclingSets[0];
      if (!best) return null;
      return `${formatMmSs(best.durationSeconds)} · ${best.avgWatts}W`;
    }
  }

  return null;
}

export function cloneSetsFromGhost(
  ghost: WorkoutExercise | undefined,
  makeId: () => string,
  targetMode?: TrainingMode
): Partial<WorkoutExercise> {
  if (!ghost) return {};
  if (targetMode && ghost.mode !== targetMode) return {};

  if (ghost.hypertrophySets?.length) {
    return {
      hypertrophySets: ghost.hypertrophySets.map(
        (s): HypertrophySet => ({ ...s, id: makeId(), completed: false })
      ),
    };
  }
  if (ghost.strengthSets?.length) {
    return {
      referenceOneRmKg: ghost.referenceOneRmKg,
      strengthSets: ghost.strengthSets.map(
        (s): StrengthSet => ({ ...s, id: makeId(), completed: false })
      ),
    };
  }
  if (ghost.calisthenicsIsometricSets?.length) {
    return {
      calisthenicsSubType: 'isometric',
      calisthenicsIsometricSets: ghost.calisthenicsIsometricSets.map(
        (s): CalisthenicsIsometricSet => ({ ...s, id: makeId(), completed: false })
      ),
    };
  }
  if (ghost.calisthenicsDynamicSets?.length) {
    return {
      calisthenicsSubType: 'dynamic',
      calisthenicsDynamicSets: ghost.calisthenicsDynamicSets.map(
        (s): CalisthenicsDynamicSet => ({ ...s, id: makeId(), completed: false })
      ),
    };
  }
  if (ghost.hyroxSets?.length) {
    return {
      hyroxSets: ghost.hyroxSets.map((s): HyroxSet => ({ ...s, id: makeId(), completed: false })),
    };
  }
  if (ghost.jumpRopeSets?.length) {
    return {
      cardioDiscipline: 'jumprope',
      jumpRopeSets: ghost.jumpRopeSets.map(
        (s): JumpRopeSet => ({ ...s, id: makeId(), completed: false })
      ),
    };
  }
  if (ghost.runningSets?.length) {
    return {
      cardioDiscipline: 'running',
      runningSets: ghost.runningSets.map(
        (s): RunningSet => ({ ...s, id: makeId(), completed: false })
      ),
    };
  }
  if (ghost.swimmingSets?.length) {
    return {
      cardioDiscipline: 'swimming',
      swimmingSets: ghost.swimmingSets.map(
        (s): SwimmingSet => ({ ...s, id: makeId(), completed: false })
      ),
    };
  }
  if (ghost.cyclingSets?.length) {
    return {
      cardioDiscipline: 'cycling',
      cyclingSets: ghost.cyclingSets.map(
        (s): CyclingSet => ({ ...s, id: makeId(), completed: false })
      ),
    };
  }

  return {};
}
