// Human body systems data

export interface BodySystemData {
  id: string
  name: string
  description: string
  organs: string[]
  functions: string[]
  facts: string[]
  color: number
  icon: string
}

export const BODY_SYSTEMS: BodySystemData[] = [
  {
    id: 'nervous',
    name: 'Nervous System',
    description: 'The body\'s communication network, coordinating actions and sensory information by transmitting signals between different parts of the body.',
    organs: ['Brain', 'Spinal Cord', 'Peripheral Nerves', 'Sensory Organs'],
    functions: [
      'Process sensory input (vision, hearing, touch, taste, smell)',
      'Coordinate voluntary and involuntary actions',
      'Regulate homeostasis (temperature, heart rate, breathing)',
      'Enable cognition, memory, emotion, and consciousness',
      'Control endocrine system via hypothalamus',
    ],
    facts: [
      'The brain contains ~86 billion neurons and ~85 billion glial cells',
      'Signals travel up to 120 m/s (432 km/h) in myelinated axons',
      'The brain uses 20% of the body\'s energy despite being 2% of its weight',
      'Neuroplasticity allows the brain to reorganize throughout life',
      'The enteric nervous system ("second brain") has 100–500 million neurons',
    ],
    color: 0x8b5cf6,
    icon: 'brain',
  },
  {
    id: 'circulatory',
    name: 'Circulatory System',
    description: 'Transports blood, nutrients, oxygen, hormones, and waste products throughout the body. The heart acts as a dual pump for pulmonary and systemic circulation.',
    organs: ['Heart', 'Arteries', 'Veins', 'Capillaries', 'Blood'],
    functions: [
      'Deliver oxygen and nutrients to all cells',
      'Remove carbon dioxide and metabolic waste',
      'Transport hormones and signaling molecules',
      'Regulate body temperature and pH',
      'Support immune response (white blood cells, antibodies)',
    ],
    facts: [
      'Heart beats ~100,000 times/day, ~3 billion times in a lifetime',
      'Blood travels ~19,000 km (12,000 miles) daily through vessels',
      'Capillaries are so narrow only one red blood cell fits through',
      'Total blood vessel length: ~100,000 km in adults',
      'Red blood cells live ~120 days; 2 million made per second',
    ],
    color: 0xef4444,
    icon: 'heart',
  },
  {
    id: 'respiratory',
    name: 'Respiratory System',
    description: 'Facilitates gas exchange—taking in oxygen and expelling carbon dioxide. The lungs provide a massive surface area (~70 m²) for diffusion.',
    organs: ['Nose', 'Trachea', 'Bronchi', 'Lungs', 'Alveoli', 'Diaphragm'],
    functions: [
      'Inhale oxygen, exhale carbon dioxide',
      'Filter, warm, and humidify incoming air',
      'Enable speech via vocal cords',
      'Regulate blood pH through CO₂ levels',
      'Defend against pathogens (mucus, cilia, macrophages)',
    ],
    facts: [
      'Adults breathe 12–20 times/minute (~20,000 breaths/day)',
      'Lungs contain ~300–500 million alveoli',
      'Surface area for gas exchange: ~70 m² (tennis court)',
      'Left lung has 2 lobes; right lung has 3 (space for heart)',
      'Oxygen diffuses 0.5 μm from alveolus to capillary blood',
    ],
    color: 0x06b6d4,
    icon: 'lungs',
  },
  {
    id: 'digestive',
    name: 'Digestive System',
    description: 'Breaks down food into absorbable nutrients, absorbs them into the bloodstream, and eliminates waste. A 9-meter tube with specialized regions.',
    organs: ['Mouth', 'Esophagus', 'Stomach', 'Small Intestine', 'Large Intestine', 'Liver', 'Pancreas', 'Gallbladder'],
    functions: [
      'Mechanical breakdown (chewing, churning)',
      'Chemical digestion (enzymes, acid, bile)',
      'Nutrient absorption (mostly in small intestine)',
      'Water and electrolyte absorption (large intestine)',
      'Microbiome fermentation (vitamins, short-chain fatty acids)',
    ],
    facts: [
      'Small intestine: ~6 m long, surface area ~250 m² (villi/microvilli)',
      'Stomach pH: 1.5–3.5 (strong enough to dissolve metal)',
      'Liver performs 500+ functions; regenerates from 25% mass',
      'Gut microbiome: ~100 trillion bacteria, 1000+ species',
      'Food transit time: 24–72 hours total',
    ],
    color: 0xf97316,
    icon: 'digestive',
  },
  {
    id: 'skeletal',
    name: 'Skeletal System',
    description: 'Provides structure, protects organs, enables movement, stores minerals, and produces blood cells. 206 bones in adults (300+ at birth).',
    organs: ['Bones', 'Cartilage', 'Ligaments', 'Tendons', 'Joints', 'Bone Marrow'],
    functions: [
      'Support and shape the body',
      'Protect vital organs (skull, ribs, vertebrae)',
      'Enable movement via lever system with muscles',
      'Store calcium and phosphate (99% of body\'s calcium)',
      'Hematopoiesis: produce blood cells in bone marrow',
    ],
    facts: [
      'Bones are living tissue—constantly remodeling (10%/year)',
      'Femur is strongest bone; can support 30x body weight',
      'Smallest bone: stapes in ear (3 mm)',
      'Bone is stronger than concrete by weight',
      'Osteocytes (bone cells) sense mechanical stress',
    ],
    color: 0xe2e8f0,
    icon: 'skeleton',
  },
  {
    id: 'muscular',
    name: 'Muscular System',
    description: 'Enables movement, maintains posture, generates heat, and supports circulation. Three types: skeletal (voluntary), cardiac (heart), and smooth (involuntary).',
    organs: ['Skeletal Muscles', 'Cardiac Muscle', 'Smooth Muscle', 'Tendons'],
    functions: [
      'Voluntary movement (skeletal muscle)',
      'Pump blood (cardiac muscle)',
      'Move food, constrict vessels, control pupils (smooth muscle)',
      'Maintain posture and stabilize joints',
      'Generate heat (shivering thermogenesis)',
    ],
    facts: [
      '~650 skeletal muscles make up ~40% of body weight',
      'Muscle fibers contain sarcomeres (smallest contractile unit)',
      'ATP powers myosin-actin cross-bridge cycling',
      'Cardiac muscle: autorhythmic, fatigue-resistant, branched',
      'Smooth muscle: no striations, involuntary, single nucleus',
    ],
    color: 0xfb923c,
    icon: 'muscular',
  },
]

export const ORGAN_DETAILS = {
  brain: {
    name: 'Brain',
    system: 'nervous',
    description: 'The control center of the nervous system, processing sensory information, controlling behavior, and enabling consciousness.',
    regions: [
      { name: 'Cerebrum', function: 'Higher cognition, voluntary movement, sensory processing' },
      { name: 'Cerebellum', function: 'Coordination, balance, motor learning' },
      { name: 'Brainstem', function: 'Vital functions: breathing, heart rate, consciousness' },
      { name: 'Limbic System', function: 'Emotion, memory, motivation' },
    ],
    facts: [
      'Cerebral cortex: 2–4 mm thick, 6 layers, ~16 billion neurons',
      'Left hemisphere: language, logic; Right: spatial, creative',
      'Corpus callosum: 200+ million fibers connecting hemispheres',
      'Blood-brain barrier protects from toxins and pathogens',
      'Sleep clears metabolic waste via glymphatic system',
    ],
    color: 0x8b5cf6,
  },
  heart: {
    name: 'Heart',
    system: 'circulatory',
    description: 'A four-chambered muscular pump that keeps blood in constant motion through the pulmonary and systemic circuits.',
    regions: [
      { name: 'Right Atrium', function: 'Receives deoxygenated blood from body' },
      { name: 'Right Ventricle', function: 'Pumps blood to lungs (pulmonary circulation)' },
      { name: 'Left Atrium', function: 'Receives oxygenated blood from lungs' },
      { name: 'Left Ventricle', function: 'Pumps blood to body (systemic circulation)' },
    ],
    facts: [
      'Heart has its own pacemaker (SA node) and conduction system',
      'Coronary arteries supply the heart muscle itself',
      'Valves (tricuspid, pulmonary, mitral, aortic) ensure one-way flow',
      'Cardiac output: ~5 L/min at rest, up to 25 L/min during exercise',
      'Heart rate variability indicates autonomic nervous system balance',
    ],
    color: 0xef4444,
  },
  lungs: {
    name: 'Lungs',
    system: 'respiratory',
    description: 'Paired organs for gas exchange. Right lung has 3 lobes, left has 2. Alveoli provide massive surface area for O₂/CO₂ diffusion.',
    regions: [
      { name: 'Trachea', function: 'Air passage to bronchi' },
      { name: 'Bronchi/Bronchioles', function: 'Distribute air to alveoli' },
      { name: 'Alveoli', function: 'Gas exchange (O₂ in, CO₂ out)' },
      { name: 'Pleura', function: 'Membranes allowing smooth lung expansion' },
    ],
    facts: [
      'Total alveolar surface area: ~70 m²',
      'Alveolar walls: 0.5 μm thick (single cell layer)',
      'Surfactant reduces surface tension, prevents collapse',
      'Breathing driven by diaphragm (75%) and intercostal muscles',
      'Residual volume: ~1.2 L air always remains in lungs',
    ],
    color: 0x06b6d4,
  },
  stomach: {
    name: 'Stomach',
    system: 'digestive',
    description: 'A muscular sac that churns food and initiates protein digestion with acid and enzymes. Can expand from 50 mL to 1.5+ L.',
    regions: [
      { name: 'Fundus', function: 'Stores undigested food and gases' },
      { name: 'Body', function: 'Main mixing and digestion chamber' },
      { name: 'Antrum', function: 'Grinds food into chyme' },
      { name: 'Pylorus', function: 'Controls release to small intestine' },
    ],
    facts: [
      'Gastric juice: HCl (pH 1.5–3.5), pepsin, mucus, intrinsic factor',
      'Mucus layer protects stomach lining from acid',
      'Chyme released slowly (~3 mL at a time) into duodenum',
      'Vagus nerve stimulates acid secretion (cephalic phase)',
      'Emptying: liquids 10–20 min, solids 2–4 hours',
    ],
    color: 0xf97316,
  },
  femur: {
    name: 'Femur',
    system: 'skeletal',
    description: 'The longest, strongest bone in the human body. Forms hip joint (ball-and-socket) and knee joint (hinge).',
    regions: [
      { name: 'Head', function: 'Articulates with acetabulum (hip joint)' },
      { name: 'Neck', function: 'Common fracture site (osteoporosis)' },
      { name: 'Shaft', function: 'Weight-bearing, slight anterior bow' },
      { name: 'Condyles', function: 'Articulate with tibia (knee joint)' },
    ],
    facts: [
      'Can withstand 1,800–2,500 N compressive force',
      'Angle of inclination: ~125° (varies with age)',
      'Blood supply: medial/lateral circumflex femoral arteries',
      'Fracture healing: callus formation → remodeling (months)',
      'Hip replacement: >450,000/year in US alone',
    ],
    color: 0xe2e8f0,
  },
  biceps: {
    name: 'Biceps Brachii',
    system: 'muscular',
    description: 'A two-headed muscle on the anterior upper arm. Primary supinator of forearm and flexor of elbow.',
    regions: [
      { name: 'Long Head', function: 'Originates from supraglenoid tubercle' },
      { name: 'Short Head', function: 'Originates from coracoid process' },
      { name: 'Tendon', function: 'Inserts on radial tuberosity (biceps tendon)' },
    ],
    facts: [
      'Crosses shoulder AND elbow joints (two-joint muscle)',
      'Supination strongest at 90° elbow flexion',
      'Long head tendon: common site of tendinitis/rupture',
      'Popeye deformity: ruptured tendon retracts distally',
      'Innervated by musculocutaneous nerve (C5–C6)',
    ],
    color: 0xfb923c,
  },
}