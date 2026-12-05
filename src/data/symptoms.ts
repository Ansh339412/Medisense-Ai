import type { AgeRange, FollowUpQuestion, SymptomItem } from '../types/assessment';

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
  // Safety-screening conditional questions (primary structured emergency detection)
  {
    id: 'breathing-at-rest',
    symptomIds: ['cough', 'mild-shortness-of-breath', 'chest-discomfort-mild', 'sore-throat'],
    domain: 'safety_screening',
    question: 'Are you having severe trouble breathing right now while resting, or struggling to speak full sentences?',
    helperText: 'Safety screening question — helps determine whether immediate emergency care is needed.',
    options: [
      { value: 'no', label: 'No, breathing is manageable at rest' },
      { value: 'mild-effort', label: 'Slightly winded with activity only', elevatesCareLevel: 'prompt_medical_evaluation' },
      {
        value: 'yes-severe',
        label: 'Yes, severe trouble breathing at rest',
        triggersEmergencyRuleId: 'emergency-breathing',
      },
      { value: 'unknown', label: 'Not sure / Unable to tell', elevatesCareLevel: 'routine_primary_care' },
    ],
  },
  {
    id: 'chest-pain-characteristics',
    symptomIds: ['chest-discomfort-mild', 'palpitations', 'mild-shortness-of-breath'],
    domain: 'safety_screening',
    question: 'Is the chest discomfort severe, crushing, persistent, or spreading to your arm, jaw, neck, or back?',
    helperText: 'Safety screening question — identifies potential cardiac warning signs.',
    options: [
      { value: 'no', label: 'No, it is mild and localized' },
      { value: 'worsening', label: 'It is recurring or worsening with exertion', elevatesCareLevel: 'urgent_care' },
      {
        value: 'yes-severe',
        label: 'Yes, severe, crushing, or spreading pain',
        triggersEmergencyRuleId: 'emergency-chest-pain',
      },
      { value: 'unknown', label: 'Not sure / Hard to describe', elevatesCareLevel: 'prompt_medical_evaluation' },
    ],
  },
  {
    id: 'neuro-red-flags',
    symptomIds: ['headache', 'dizziness'],
    domain: 'safety_screening',
    question: 'Have you noticed any sudden facial drooping, one-sided weakness/numbness, confusion, or sudden vision/speech trouble?',
    helperText: 'Safety screening question — sudden neurological changes require emergency evaluation.',
    options: [
      { value: 'no', label: 'No neurological warning signs' },
      { value: 'worst-headache', label: 'Sudden "worst-ever" thunderclap headache', triggersEmergencyRuleId: 'emergency-stroke-neuro' },
      { value: 'yes-neuro', label: 'Yes, sudden weakness, drooping, or speech/vision change', triggersEmergencyRuleId: 'emergency-stroke-neuro' },
      { value: 'unknown', label: 'Not sure / Difficult to assess', elevatesCareLevel: 'prompt_medical_evaluation' },
    ],
  },
  {
    id: 'meningeal-red-flags',
    symptomIds: ['fever', 'headache', 'back-pain'],
    domain: 'safety_screening',
    question: 'Do you have a stiff neck alongside fever, severe sensitivity to light, or a new non-fading rash?',
    helperText: 'Safety screening question — checks for potential acute central nervous system infection.',
    options: [
      { value: 'no', label: 'No stiff neck with fever or light sensitivity' },
      {
        value: 'yes-meningeal',
        label: 'Yes, stiff neck with fever or severe light sensitivity',
        triggersEmergencyRuleId: 'emergency-meningeal-infection',
      },
      { value: 'unknown', label: 'Not sure', elevatesCareLevel: 'routine_primary_care' },
    ],
  },
  {
    id: 'hydration-fluids',
    symptomIds: ['fever', 'nausea-vomiting', 'diarrhea', 'abdominal-discomfort'],
    domain: 'safety_screening',
    question: 'Are you able to keep fluids down and stay hydrated?',
    helperText: 'Inability to keep fluids down can lead to dehydration requiring prompt care.',
    options: [
      { value: 'yes', label: 'Yes, drinking fluids normally' },
      { value: 'limited', label: 'Taking small sips only', elevatesCareLevel: 'prompt_medical_evaluation' },
      { value: 'no-fluids', label: 'Unable to keep fluids down for 12+ hours', elevatesCareLevel: 'urgent_care' },
      { value: 'unknown', label: 'Not sure', elevatesCareLevel: 'routine_primary_care' },
    ],
  },
  {
    id: 'allergy-swelling',
    symptomIds: ['skin-rash'],
    domain: 'safety_screening',
    question: 'Is the rash accompanied by swelling of the lips, tongue, face, or throat, or difficulty breathing?',
    helperText: 'Safety screening question — swelling of the airway is a medical emergency.',
    options: [
      { value: 'no', label: 'No, skin symptoms only' },
      { value: 'spreading', label: 'Spreading quickly with fever', elevatesCareLevel: 'urgent_care' },
      { value: 'yes-airway', label: 'Yes, lip/tongue/throat swelling or breathing trouble', triggersEmergencyRuleId: 'emergency-anaphylaxis' },
      { value: 'unknown', label: 'Not sure', elevatesCareLevel: 'prompt_medical_evaluation' },
    ],
  },

  // Adaptive conditional clinical context questions (asked only when relevant)
  {
    id: 'body-region',
    symptomIds: ['abdominal-discomfort', 'back-pain', 'body-aches', 'skin-rash'],
    domain: 'body_region',
    question: 'Which body region is primarily affected?',
    helperText: 'Helps organize location details for a doctor consultation.',
    options: [
      { value: 'localized-single', label: 'One localized area' },
      { value: 'upper-torso', label: 'Upper torso, neck, or shoulders' },
      { value: 'lower-abdomen-back', label: 'Lower abdomen or lower back' },
      { value: 'widespread', label: 'Multiple areas or widespread', elevatesCareLevel: 'routine_primary_care' },
      { value: 'unknown', label: 'Not sure / Moves around' },
    ],
  },
  {
    id: 'frequency-previous-episodes',
    symptomIds: ['headache', 'dizziness', 'palpitations', 'abdominal-discomfort', 'back-pain'],
    domain: 'frequency_episodes',
    question: 'How often does this occur, and have you had similar episodes before?',
    helperText: 'Distinguishing first-time symptoms from recurring patterns helps clinicians evaluate next steps.',
    options: [
      { value: 'first-time', label: 'First time experiencing this' },
      { value: 'occasional-prior', label: 'Had similar mild episodes before' },
      { value: 'frequent-recurring', label: 'Happening repeatedly or increasing in frequency', elevatesCareLevel: 'routine_primary_care' },
      { value: 'unknown', label: 'Not sure' },
    ],
  },
  {
    id: 'medical-history-conditions',
    symptomIds: ['chest-discomfort-mild', 'palpitations', 'mild-shortness-of-breath', 'fever', 'dizziness'],
    domain: 'medical_history',
    question: 'Do you have a known medical history of heart disease, asthma/COPD, diabetes, high blood pressure, or immune conditions?',
    helperText: 'Underlying conditions can influence how promptly a clinician should review symptoms.',
    options: [
      { value: 'no', label: 'No known chronic conditions listed above' },
      { value: 'yes-chronic', label: 'Yes, one or more listed conditions', elevatesCareLevel: 'prompt_medical_evaluation' },
      { value: 'unknown', label: 'Not sure / Prefer not to specify' },
    ],
  },
  {
    id: 'medications-allergies',
    symptomIds: ['skin-rash', 'dizziness', 'nausea-vomiting', 'palpitations', 'headache'],
    domain: 'medications_allergies',
    question: 'Did these symptoms start after a new medication, supplement, food, or known allergen exposure?',
    helperText: 'Never stop a prescribed medication without consulting a clinician.',
    options: [
      { value: 'no', label: 'No recent change or exposure' },
      { value: 'yes-new-med-or-allergen', label: 'Yes, started after a new medication or exposure', elevatesCareLevel: 'prompt_medical_evaluation' },
      { value: 'unknown', label: 'Not sure' },
    ],
  },
  {
    id: 'family-history-cardiac',
    symptomIds: ['chest-discomfort-mild', 'palpitations'],
    domain: 'family_history',
    question: 'Is there a family history of early heart disease or unexplained sudden cardiac events?',
    helperText: 'Relevant context to share with a primary care clinician or cardiologist.',
    options: [
      { value: 'no', label: 'No known family history' },
      { value: 'yes-family', label: 'Yes', elevatesCareLevel: 'routine_primary_care' },
      { value: 'unknown', label: 'Unknown' },
    ],
  },
  {
    id: 'pregnancy-screening',
    symptomIds: ['abdominal-discomfort', 'nausea-vomiting', 'dizziness', 'headache'],
    ageRanges: ['18-29', '30-44'],
    domain: 'pregnancy_screening',
    question: 'Could you currently be pregnant or have given birth within the past 6 weeks?',
    helperText: 'Shown only for relevant age ranges and symptoms; certain symptoms warrant prompt obstetric review.',
    options: [
      { value: 'no', label: 'No / Not applicable' },
      { value: 'yes-pregnant-postpartum', label: 'Yes, pregnant or recently postpartum', elevatesCareLevel: 'prompt_medical_evaluation' },
      { value: 'unknown', label: 'Not sure' },
    ],
  },

  // Global follow-up questions
  {
    id: 'daily-functioning',
    symptomIds: ['all'],
    domain: 'progression',
    question: 'How much are these symptoms affecting your normal daily activities?',
    helperText: 'Helps organize your consultation summary for a clinician.',
    options: [
      { value: 'minimal', label: 'Minimal impact — able to carry out normal routine' },
      { value: 'moderate', label: 'Moderate impact — slowing down work or rest', elevatesCareLevel: 'routine_primary_care' },
      { value: 'significant', label: 'Significant impact — unable to perform usual activities', elevatesCareLevel: 'prompt_medical_evaluation' },
      { value: 'unknown', label: 'Not sure' },
    ],
  },
  {
    id: 'symptom-progression',
    symptomIds: ['all'],
    domain: 'progression',
    question: 'Over the past 24 hours, how have your symptoms changed?',
    helperText: 'Clinicians commonly ask about symptom trajectory.',
    options: [
      { value: 'improving', label: 'Gradually improving' },
      { value: 'stable', label: 'Staying about the same' },
      { value: 'worsening', label: 'Noticeably getting worse', elevatesCareLevel: 'prompt_medical_evaluation' },
      { value: 'unknown', label: 'Not sure' },
    ],
  },
];

export function isSafetyScreeningQuestion(question: FollowUpQuestion): boolean {
  return (
    question.domain === 'safety_screening' ||
    question.options.some((opt) => Boolean(opt.triggersEmergencyRuleId))
  );
}

export function getRelevantFollowUpQuestions(
  selectedSymptomIds: string[],
  ageRange?: AgeRange | ''
): FollowUpQuestion[] {
  const idSet = new Set(selectedSymptomIds);
  return FOLLOW_UP_QUESTIONS.filter((q) => {
    const symptomMatches =
      q.symptomIds.includes('all') || q.symptomIds.some((id) => idSet.has(id));
    if (!symptomMatches) return false;
    if (q.ageRanges && q.ageRanges.length > 0) {
      if (!ageRange) return false;
      return q.ageRanges.includes(ageRange);
    }
    return true;
  });
}
