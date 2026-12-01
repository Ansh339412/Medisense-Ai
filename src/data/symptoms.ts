import type { FollowUpQuestion, SymptomItem } from '../types/assessment';

export const SYMPTOM_CATALOG: SymptomItem[] = [
  // Emergency Warning Signs (explicitly selectable so users can report them accurately)
  {
    id: 'severe-breathing-difficulty',
    label: 'Severe difficulty breathing',
    category: 'Emergency Warning',
    description: 'Gasping for air, unable to speak full sentences, or severe shortness of breath at rest.',
    isRedFlag: true,
    educationalCategories: ['Acute cardiopulmonary emergency'],
  },
  {
    id: 'severe-chest-pain',
    label: 'Severe or persistent chest pain / pressure',
    category: 'Emergency Warning',
    description: 'Crushing, squeezing, or persistent chest pain, especially spreading to arm, jaw, or back.',
    isRedFlag: true,
    educationalCategories: ['Acute cardiac or vascular emergency'],
  },
  {
    id: 'facial-drooping',
    label: 'Sudden facial drooping',
    category: 'Emergency Warning',
    description: 'One side of the face drooping or feeling numb suddenly.',
    isRedFlag: true,
    educationalCategories: ['Acute neurological emergency'],
  },
  {
    id: 'one-sided-weakness',
    label: 'Sudden weakness or numbness on one side',
    category: 'Emergency Warning',
    description: 'Sudden loss of strength or sensation in one arm, leg, or side of the body.',
    isRedFlag: true,
    educationalCategories: ['Acute neurological emergency'],
  },
  {
    id: 'sudden-speech-vision',
    label: 'Sudden speech or vision difficulty',
    category: 'Emergency Warning',
    description: 'Sudden slurred speech, trouble understanding words, or sudden vision loss.',
    isRedFlag: true,
    educationalCategories: ['Acute neurological emergency'],
  },
  {
    id: 'unconsciousness',
    label: 'Unconsciousness or unresponsiveness',
    category: 'Emergency Warning',
    description: 'Fainting with unresponsiveness, inability to wake up, or sudden collapse.',
    isRedFlag: true,
    educationalCategories: ['Acute neurological or circulatory emergency'],
  },
  {
    id: 'uncontrolled-bleeding',
    label: 'Severe uncontrolled bleeding',
    category: 'Emergency Warning',
    description: 'Heavy bleeding that does not slow or stop with firm direct pressure.',
    isRedFlag: true,
    educationalCategories: ['Acute hemorrhagic emergency'],
  },
  {
    id: 'severe-allergic-reaction',
    label: 'Severe allergic reaction with swelling or breathing trouble',
    category: 'Emergency Warning',
    description: 'Rapid swelling of lips, tongue, or throat, widespread hives, or wheezing.',
    isRedFlag: true,
    educationalCategories: ['Acute anaphylactic emergency'],
  },

  // Common Non-Emergency Symptoms
  {
    id: 'headache',
    label: 'Headache',
    category: 'Neurological',
    description: 'Pain or pressure in the head, temples, or behind the eyes.',
    educationalCategories: [
      'Tension or stress-related headache patterns',
      'Migraine or sinus-related discomfort',
      'Dehydration, eye strain, or sleep disruption',
    ],
  },
  {
    id: 'fever',
    label: 'Fever or chills',
    category: 'General',
    description: 'Elevated body temperature, feeling hot, shivering, or sweating.',
    educationalCategories: [
      'Common viral or bacterial infections',
      'Inflammatory immune responses',
      'Heat-related or post-vaccination reactions',
    ],
  },
  {
    id: 'cough',
    label: 'Cough',
    category: 'Respiratory',
    description: 'Dry or productive coughing.',
    educationalCategories: [
      'Upper respiratory tract infections',
      'Airway irritation, allergies, or post-nasal drip',
      'Environmental triggers (dust, smoke, dry air)',
    ],
  },
  {
    id: 'sore-throat',
    label: 'Sore throat',
    category: 'Respiratory',
    description: 'Pain, scratchiness, or irritation when swallowing.',
    educationalCategories: [
      'Viral pharyngitis or common cold',
      'Bacterial throat infections',
      'Dry air, voice strain, or allergic post-nasal drip',
    ],
  },
  {
    id: 'nasal-congestion',
    label: 'Runny or blocked nose',
    category: 'Respiratory',
    description: 'Nasal congestion, sneezing, or sinus pressure.',
    educationalCategories: [
      'Seasonal or environmental allergies',
      'Upper respiratory viral illness',
      'Sinus irritation',
    ],
  },
  {
    id: 'mild-shortness-of-breath',
    label: 'Mild shortness of breath on exertion',
    category: 'Respiratory',
    description: 'Feeling winded during activity, without distress at rest.',
    educationalCategories: [
      'Respiratory airway sensitivity or deconditioning',
      'Cardiopulmonary factors warranting clinician review',
      'Anemia or altitude/environmental changes',
    ],
  },
  {
    id: 'fatigue',
    label: 'Fatigue or low energy',
    category: 'General',
    description: 'Persistent tiredness, lack of stamina, or sluggishness.',
    educationalCategories: [
      'Sleep quality, stress, or workload factors',
      'Recovery from viral illness or nutritional deficiencies',
      'Metabolic or thyroid-related factors',
    ],
  },
  {
    id: 'nausea-vomiting',
    label: 'Nausea or vomiting',
    category: 'Digestive',
    description: 'Queasy stomach or throwing up.',
    educationalCategories: [
      'Gastrointestinal viral illness or food sensitivity',
      'Hydration or dietary irritation',
      'Medication side effects or inner-ear balance factors',
    ],
  },
  {
    id: 'abdominal-discomfort',
    label: 'Abdominal discomfort or cramping',
    category: 'Digestive',
    description: 'Stomach ache, bloating, or mild-to-moderate cramps.',
    educationalCategories: [
      'Indigestion, acid reflux, or dietary factors',
      'Gastrointestinal infection or bowel motility changes',
      'Localized organ inflammation requiring clinical assessment if persistent',
    ],
  },
  {
    id: 'diarrhea',
    label: 'Loose stools or diarrhea',
    category: 'Digestive',
    description: 'Frequent watery or loose bowel movements.',
    educationalCategories: [
      'Acute gastroenteritis or food-borne irritation',
      'Dietary intolerance or medication effects',
      'Hydration monitoring priority',
    ],
  },
  {
    id: 'body-aches',
    label: 'Muscle or joint aches',
    category: 'Musculoskeletal',
    description: 'Soreness, stiffness, or aching in muscles or joints.',
    educationalCategories: [
      'Physical strain, posture, or overuse',
      'Systemic viral illness',
      'Inflammatory joint conditions if persistent',
    ],
  },
  {
    id: 'back-pain',
    label: 'Back or neck pain',
    category: 'Musculoskeletal',
    description: 'Localized ache or stiffness along the spine or neck.',
    educationalCategories: [
      'Muscular strain or ergonomic posture factors',
      'Mechanical spinal irritation',
      'Nerve compression if accompanied by radiating numbness',
    ],
  },
  {
    id: 'dizziness',
    label: 'Dizziness or lightheadedness',
    category: 'Neurological',
    description: 'Feeling woozy, unsteady, or briefly lightheaded when standing.',
    educationalCategories: [
      'Hydration or blood pressure fluctuations on standing',
      'Inner ear balance changes',
      'Fatigue, low blood sugar, or medication effects',
    ],
  },
  {
    id: 'palpitations',
    label: 'Heart palpitations',
    category: 'Cardiovascular',
    description: 'Sensation of a racing, fluttering, or pounding heartbeat.',
    educationalCategories: [
      'Stress, caffeine, dehydration, or poor sleep',
      'Heart rhythm variations that benefit from clinical evaluation',
      'Thyroid or metabolic influences',
    ],
  },
  {
    id: 'skin-rash',
    label: 'Skin rash or itching',
    category: 'Skin & Allergic',
    description: 'Redness, bumps, dry patches, or localized itching.',
    educationalCategories: [
      'Contact dermatitis or mild allergic reaction',
      'Dry skin, eczema, or localized skin irritation',
      'Viral exanthems or insect bites',
    ],
  },
  {
    id: 'chest-discomfort-mild',
    label: 'Mild chest tightness or heartburn',
    category: 'Cardiovascular',
    description: 'Mild burning or tightness in the chest area.',
    educationalCategories: [
      'Gastroesophageal reflux (heartburn)',
      'Chest wall muscular strain',
      'Cardiopulmonary causes that should be evaluated by a clinician',
    ],
  },
];

export const FOLLOW_UP_QUESTIONS: FollowUpQuestion[] = [
  {
    id: 'breathing-at-rest',
    symptomIds: ['cough', 'mild-shortness-of-breath', 'chest-discomfort-mild', 'sore-throat'],
    question: 'Are you having severe trouble breathing right now while resting, or struggling to speak full sentences?',
    helperText: 'This helps our safety check determine whether immediate emergency care is needed.',
    options: [
      { value: 'no', label: 'No, breathing is manageable at rest' },
      { value: 'mild-effort', label: 'Slightly winded with activity only', elevatesCareLevel: 'prompt_medical_evaluation' },
      {
        value: 'yes-severe',
        label: 'Yes, severe trouble breathing at rest',
        triggersEmergencyRuleId: 'emergency-breathing',
      },
    ],
  },
  {
    id: 'chest-pain-characteristics',
    symptomIds: ['chest-discomfort-mild', 'palpitations', 'mild-shortness-of-breath'],
    question: 'Is the chest discomfort severe, crushing, persistent, or spreading to your arm, jaw, neck, or back?',
    helperText: 'Promptly identifying cardiac warning signs is a critical safety step.',
    options: [
      { value: 'no', label: 'No, it is mild and localized' },
      { value: 'worsening', label: 'It is recurring or worsening with exertion', elevatesCareLevel: 'urgent_care' },
      {
        value: 'yes-severe',
        label: 'Yes, severe, crushing, or spreading pain',
        triggersEmergencyRuleId: 'emergency-chest-pain',
      },
    ],
  },
  {
    id: 'neuro-red-flags',
    symptomIds: ['headache', 'dizziness'],
    question: 'Have you noticed any sudden facial drooping, one-sided weakness/numbness, confusion, or sudden vision/speech trouble?',
    helperText: 'Sudden neurological changes require urgent emergency evaluation.',
    options: [
      { value: 'no', label: 'No neurological warning signs' },
      { value: 'worst-headache', label: 'Sudden "worst-ever" thunderclap headache', triggersEmergencyRuleId: 'emergency-stroke-neuro' },
      { value: 'yes-neuro', label: 'Yes, sudden weakness, drooping, or speech/vision change', triggersEmergencyRuleId: 'emergency-stroke-neuro' },
    ],
  },
  {
    id: 'hydration-fluids',
    symptomIds: ['fever', 'nausea-vomiting', 'diarrhea', 'abdominal-discomfort'],
    question: 'Are you able to keep fluids down and stay hydrated?',
    helperText: 'Inability to keep fluids down can lead to dehydration requiring prompt care.',
    options: [
      { value: 'yes', label: 'Yes, drinking fluids normally' },
      { value: 'limited', label: 'Taking small sips only', elevatesCareLevel: 'prompt_medical_evaluation' },
      { value: 'no-fluids', label: 'Unable to keep fluids down for 12+ hours', elevatesCareLevel: 'urgent_care' },
    ],
  },
  {
    id: 'allergy-swelling',
    symptomIds: ['skin-rash'],
    question: 'Is the rash accompanied by swelling of the lips, tongue, face, or throat, or difficulty breathing?',
    helperText: 'Swelling of the airway is a medical emergency.',
    options: [
      { value: 'no', label: 'No, skin symptoms only' },
      { value: 'spreading', label: 'Spreading quickly with fever', elevatesCareLevel: 'urgent_care' },
      { value: 'yes-airway', label: 'Yes, lip/tongue/throat swelling or breathing trouble', triggersEmergencyRuleId: 'emergency-anaphylaxis' },
    ],
  },
  {
    id: 'daily-functioning',
    symptomIds: ['all'],
    question: 'How much are these symptoms affecting your normal daily activities?',
    helperText: 'Helps organize your consultation summary for a clinician.',
    options: [
      { value: 'minimal', label: 'Minimal impact — able to carry out normal routine' },
      { value: 'moderate', label: 'Moderate impact — slowing down work or rest', elevatesCareLevel: 'routine_primary_care' },
      { value: 'significant', label: 'Significant impact — unable to perform usual activities', elevatesCareLevel: 'prompt_medical_evaluation' },
    ],
  },
  {
    id: 'symptom-progression',
    symptomIds: ['all'],
    question: 'Over the past 24 hours, how have your symptoms changed?',
    helperText: 'Clinicians commonly ask about symptom trajectory.',
    options: [
      { value: 'improving', label: 'Gradually improving' },
      { value: 'stable', label: 'Staying about the same' },
      { value: 'worsening', label: 'Noticeably getting worse', elevatesCareLevel: 'prompt_medical_evaluation' },
    ],
  },
];

export function getRelevantFollowUpQuestions(selectedSymptomIds: string[]): FollowUpQuestion[] {
  const idSet = new Set(selectedSymptomIds);
  return FOLLOW_UP_QUESTIONS.filter(
    (q) => q.symptomIds.includes('all') || q.symptomIds.some((id) => idSet.has(id))
  );
}
