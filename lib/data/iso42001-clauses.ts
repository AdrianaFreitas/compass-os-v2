export interface ISO42001Clause {
  id: string
  title: string
  description: string
  pdcaPhase: 'Plan' | 'Do' | 'Check' | 'Act'
  questions: string[]
}

export const ISO42001_CLAUSES: ISO42001Clause[] = [
  {
    id: '4.1', title: 'Understanding the organization and its context',
    pdcaPhase: 'Plan',
    description: 'Identify internal and external factors relevant to AI governance.',
    questions: [
      'Has the organization identified relevant internal factors (culture, resources, capabilities)?',
      'Has the organization identified relevant external factors (legal, regulatory, technology)?',
      'Are these factors documented and reviewed periodically?',
    ],
  },
  {
    id: '4.2', title: 'Understanding needs of interested parties',
    pdcaPhase: 'Plan',
    description: 'Identify stakeholders and their requirements.',
    questions: [
      'Has the organization identified all relevant interested parties?',
      'Are the needs and expectations of interested parties documented?',
      'Is there a process to monitor changes in stakeholder requirements?',
    ],
  },
  {
    id: '4.3', title: 'Determining the scope of the AIMS',
    pdcaPhase: 'Plan',
    description: 'Define the boundaries and applicability of the AI management system.',
    questions: [
      'Is the scope of the AIMS clearly defined and documented?',
      'Does the scope cover all relevant AI systems and processes?',
      'Is the scope statement approved by senior management?',
    ],
  },
  {
    id: '4.4', title: 'AI management system',
    pdcaPhase: 'Plan',
    description: 'Establish the AIMS with necessary processes and their interactions.',
    questions: [
      'Are the AIMS processes defined with clear inputs, outputs, and owners?',
      'Are process interactions mapped?',
      'Is there evidence of continual improvement of the AIMS?',
    ],
  },
  {
    id: '5.1', title: 'Leadership and commitment',
    pdcaPhase: 'Plan',
    description: 'Senior management demonstrates commitment to the AIMS.',
    questions: [
      'Has senior management approved the AI policy?',
      'Is there evidence of management actively supporting AI governance?',
      'Are AI governance objectives integrated into organizational strategy?',
    ],
  },
  {
    id: '5.2', title: 'AI policy',
    pdcaPhase: 'Plan',
    description: 'A formal AI policy is established, documented, and communicated.',
    questions: [
      'Is there a documented AI policy?',
      'Does the policy cover responsible AI principles?',
      'Is the policy communicated to all relevant staff?',
      'Is the policy reviewed at defined intervals?',
    ],
  },
  {
    id: '5.3', title: 'Roles and responsibilities',
    pdcaPhase: 'Plan',
    description: 'AIMS roles and responsibilities are assigned and documented.',
    questions: [
      'Are AI governance roles clearly defined?',
      'Are responsibilities for AIMS documented and communicated?',
      'Is there a named AI governance function or officer?',
    ],
  },
  {
    id: '6.1', title: 'Actions to address risks and opportunities',
    pdcaPhase: 'Plan',
    description: 'AI risks and opportunities are identified, assessed, and treated.',
    questions: [
      'Is there a documented AI risk assessment process?',
      'Are risk treatment options documented for identified risks?',
      'Is an AI system impact assessment process in place?',
      'Are risks and treatments reviewed periodically?',
    ],
  },
  {
    id: '6.2', title: 'AI objectives and planning',
    pdcaPhase: 'Plan',
    description: 'Measurable AI governance objectives are set and planned.',
    questions: [
      'Are AI governance objectives defined and measurable?',
      'Are objectives communicated to relevant staff?',
      'Is there a plan for achieving each objective?',
      'Are objectives monitored and reviewed?',
    ],
  },
  {
    id: '7.1', title: 'Resources',
    pdcaPhase: 'Do',
    description: 'Adequate resources are provided for the AIMS.',
    questions: [
      'Are sufficient human resources allocated to AI governance?',
      'Is there a budget for AI governance activities?',
      'Are infrastructure and tools adequate for AIMS operation?',
    ],
  },
  {
    id: '7.2', title: 'Competence',
    pdcaPhase: 'Do',
    description: 'Staff have the necessary AI governance competencies.',
    questions: [
      'Are competence requirements defined for AI governance roles?',
      'Is there evidence of training and qualification for AI staff?',
      'Are competence gaps identified and addressed?',
    ],
  },
  {
    id: '7.3', title: 'Awareness',
    pdcaPhase: 'Do',
    description: 'All relevant staff are aware of the AI policy and their AIMS role.',
    questions: [
      'Is there evidence that staff know the AI policy?',
      'Do staff understand their contribution to AIMS objectives?',
      'Are awareness activities documented?',
    ],
  },
  {
    id: '7.4', title: 'Communication',
    pdcaPhase: 'Do',
    description: 'Internal and external communication about the AIMS is managed.',
    questions: [
      'Is there a communication plan for the AIMS?',
      'Are there mechanisms for internal AI governance communication?',
      'Are external communication requirements for AI systems met?',
    ],
  },
  {
    id: '7.5', title: 'Documented information',
    pdcaPhase: 'Do',
    description: 'Required documentation is created, controlled, and maintained.',
    questions: [
      'Are AIMS documents created and maintained?',
      'Is there a document control procedure?',
      'Are records retained for the required period?',
    ],
  },
  {
    id: '8.1', title: 'Operational planning and control',
    pdcaPhase: 'Do',
    description: 'Processes for AI system development and deployment are planned and controlled.',
    questions: [
      'Are AI development and deployment processes documented?',
      'Are changes to AI systems managed through a change control process?',
      'Are outsourced processes controlled?',
    ],
  },
  {
    id: '8.2', title: 'AI risk assessment',
    pdcaPhase: 'Do',
    description: 'AI risk assessments are performed at planned intervals.',
    questions: [
      'Are AI risk assessments performed before deployment?',
      'Are risk assessments repeated when significant changes occur?',
      'Are risk assessment results documented and retained?',
    ],
  },
  {
    id: '8.3', title: 'AI risk treatment',
    pdcaPhase: 'Do',
    description: 'An AI risk treatment plan is implemented.',
    questions: [
      'Is there a documented risk treatment plan?',
      'Are treatment owners assigned?',
      'Is residual risk documented and accepted?',
    ],
  },
  {
    id: '8.4', title: 'AI system impact assessment',
    pdcaPhase: 'Do',
    description: 'AI system impact assessments are performed.',
    questions: [
      'Has an AI system impact assessment been conducted?',
      'Does the assessment cover impacts on individuals, groups, and society?',
      'Is the assessment linked to the FRIA where required?',
      'Are assessment results documented and acted upon?',
    ],
  },
  {
    id: '9.1', title: 'Monitoring, measurement, analysis and evaluation',
    pdcaPhase: 'Check',
    description: 'AIMS performance is monitored, measured, and evaluated.',
    questions: [
      'Are monitoring metrics defined for AI systems?',
      'Is performance data collected and analysed?',
      'Are monitoring results used to improve the AIMS?',
    ],
  },
  {
    id: '9.2', title: 'Internal audit',
    pdcaPhase: 'Check',
    description: 'Internal audits of the AIMS are conducted at planned intervals.',
    questions: [
      'Is there an internal audit programme for the AIMS?',
      'Are audit findings documented?',
      'Are corrective actions tracked to completion?',
    ],
  },
  {
    id: '9.3', title: 'Management review',
    pdcaPhase: 'Check',
    description: 'Senior management reviews the AIMS at planned intervals.',
    questions: [
      'Are management reviews conducted at least annually?',
      'Do reviews cover AIMS performance, risks, and objectives?',
      'Are review outputs documented and acted upon?',
    ],
  },
  {
    id: '10.1', title: 'Nonconformity and corrective action',
    pdcaPhase: 'Act',
    description: 'Nonconformities are identified, corrected, and root causes addressed.',
    questions: [
      'Is there a documented nonconformity procedure?',
      'Are root cause analyses conducted for significant nonconformities?',
      'Are corrective actions tracked to completion?',
    ],
  },
  {
    id: '10.2', title: 'Continual improvement',
    pdcaPhase: 'Act',
    description: 'The suitability, adequacy, and effectiveness of the AIMS is continually improved.',
    questions: [
      'Is there evidence of improvement actions taken?',
      'Are improvement opportunities captured from all AIMS processes?',
      'Is there a formal continual improvement process?',
    ],
  },
]
