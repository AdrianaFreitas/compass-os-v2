// Seed / demo systems for COMPASS OS development and demonstrations
// Load these via the "Load demo system" button on /register

import type { MonitoringMeasure } from '@/lib/data/fria-utils'

export interface SeedISO42001SoAEntry {
  control_id: string
  applicable: boolean
  inclusion_reason: string | null
  implementation_status: 'not_started' | 'planned' | 'partial' | 'implemented'
  owner: string | null
  evidence_refs: string[]
  notes: string | null
}

export interface SeedISO42001ClauseEntry {
  clause_id: string
  status: 'not_started' | 'in_progress' | 'compliant' | 'not_applicable'
  answers: Record<string, string>
  evidence: string
  notes: string | null
}

export interface SeedISO42001 {
  scope_statement: string | null
  org_role: 'provider' | 'deployer' | 'both' | null
  aims_maturity: string | null
  last_internal_audit: string | null
  next_review_date: string | null
  soa: SeedISO42001SoAEntry[]
  clauses: SeedISO42001ClauseEntry[]
}

export interface SeedSystem {
  id: string
  label: string
  description: string
  iso42001?: SeedISO42001
  system: {
    name: string
    purpose: string
    sector: string
    deployment_type: string
    jurisdictions: string[]
    layers: string[]
    base_model: string | null
    embedding_model: string | null
    vector_db: string | null
    orchestration_framework: string | null
    third_party_plugins: string[] | null
    vendor_name: string | null
    vendor_assessment_status: string | null
    vendor_last_audit: string | null
    fria_opted_in: boolean
  }
  /** control_ids that should be marked checked in the seeded evidence */
  evidenceChecked?: string[]
  /** last_tested dates for PoE evidence items */
  evidenceDates?: Array<{ control_id: string; last_tested: string }>
  threatModel?: Array<{
    question_id: string
    answer: string
    notes?: string
    air_risk_ref?: string
  }>
  lexarchResults?: Array<{
    article_text: string
    layer: string
    constituent: string
    control_name: string
    eoe_items: string[]
    poe_items: string[]
    maturity_level: string
    thesis_ref: string
    owasp_ref?: string
  }>
  friaContext?: {
    purpose_description: string
    deployment_context: string
    affected_populations: string
    geographic_scope: string
    operator_name: string
    assessor_name: string
    assessment_date: string
    review_date: string
    fria_team_composition: string
    stakeholder_selection_methodology: string
  }
  friaDeployment?: {
    recommendation: string
    rationale: string
    conditions: string
    approved_by: string
    approval_date: string
    next_review_date: string
    complaint_channel: string
    complaint_escalation: string
    complaint_tracking: string
    monitoring_what: string
    monitoring_frequency: string
    monitoring_triggers: string
    monitoring_measures: MonitoringMeasure[]
    governance_committee: string
    governance_frequency: string
    fria_review_cycle: string
    fria_review_triggers: string
    residual_risk_overall: string
    residual_risk_justification: string
    methodology_notes: string
    methodology_limitations: string
  }
}

export const SEED_SYSTEMS: SeedSystem[] = [
  {
    id: 'loandecide',
    label: 'LoanDecide v2',
    description: 'BFSI credit scoring · High-risk · EU + US',
    system: {
      name: 'LoanDecide v2',
      purpose:
        'Automated credit scoring and loan approval decision support system. Uses ML to assess creditworthiness and recommend approval or rejection of retail loan applications based on applicant financial data, bureau data, and behavioural signals.',
      sector: 'Banking & Finance (BFSI)',
      deployment_type: 'type4',
      jurisdictions: ['eu', 'us'],
      layers: ['model', 'orchestration', 'runtime'],
      base_model: 'XGBoost + custom neural network ensemble',
      embedding_model: null,
      vector_db: null,
      orchestration_framework: 'Internal decision engine v3.2',
      third_party_plugins: ['Experian bureau feed', 'Open Banking API'],
      vendor_name: 'FinTech Decisioning Ltd',
      vendor_assessment_status: 'Assessment complete — third-party audited (SOC 2 / ISO 27001 / equivalent)',
      vendor_last_audit: '2025-11-15',
      fria_opted_in: true,
    },

    // ── Evidence checked states (layers: model, orchestration, runtime) ─────
    evidenceChecked: [
      // Model layer — Data Governance
      'DG-MD-01', 'DG-MD-02', 'DG-MD-03',
      // Model layer — Model Security
      'MS-MD-01', 'MS-MD-02', 'MS-MD-03', 'MS-MD-04', 'MS-MD-05',
      // Model layer — Human Oversight
      'HO-MD-01',
      // Model layer — Ethics & Fairness
      'EF-MD-01',
      // Orchestration layer — Data Governance
      'DG-OR-01',
      // Orchestration layer — Output Integrity
      'OC-OR-01',
      // Orchestration layer — Human Oversight
      'HO-OR-01', 'HO-OR-02',
      // Runtime layer — Data Governance
      'DG-RT-01', 'DG-RT-02',
      // Runtime layer — Model Security
      'MS-RT-01',
      // Runtime layer — Output Integrity
      'OC-RT-01',
      // Runtime layer — Human Oversight
      'HO-RT-01', 'HO-RT-02',
    ],
    evidenceDates: [
      { control_id: 'MS-MD-04', last_tested: '2026-01-15' },
      { control_id: 'MS-MD-05', last_tested: '2026-01-15' },
      { control_id: 'HO-OR-02', last_tested: '2026-03-01' },
      { control_id: 'DG-RT-02', last_tested: '2026-03-01' },
      { control_id: 'MS-RT-01', last_tested: '2026-02-15' },
      { control_id: 'OC-RT-01', last_tested: '2026-03-15' },
      { control_id: 'HO-RT-01', last_tested: '2026-02-01' },
    ],

    // ── Threat model answers ─────────────────────────────────────────────────
    threatModel: [
      {
        question_id: 'tq-01',
        answer: 'yes',
        notes:
          'Input validation layer enforces sanitisation at all API entry points. Prompt injection risk is low for a structured ML model; mitigated by query templates and parameter binding in the decision engine.',
        air_risk_ref: 'R317',
      },
      {
        question_id: 'tq-02',
        answer: 'yes',
        notes:
          'All connections to Experian bureau feed and Open Banking API use TLS 1.3. Service-to-service authentication via mTLS. Segregated VPCs for each third-party integration. Internal decision engine API requires signed JWT tokens.',
        air_risk_ref: 'R315',
      },
      {
        question_id: 'tq-03',
        answer: 'yes',
        notes:
          'Acceptable use matrix (DG-TR-04) enforced and communicated at onboarding. DLP tools monitor all data egress from the underwriting platform. Shadow AI usage monitored via network proxy. Annual awareness training completed for all underwriting staff.',
        air_risk_ref: 'R342',
      },
      {
        question_id: 'tq-04',
        answer: 'yes',
        notes:
          'XGBoost model weights and neural network weights encrypted at rest (AES-256) and in transit (TLS 1.3). Access restricted to MLOps team with MFA enforced. Model registry access logs reviewed monthly. EULA reviewed — FinTech Decisioning Ltd confirms IP ownership.',
        air_risk_ref: 'R316',
      },
      {
        question_id: 'tq-05',
        answer: 'partial',
        notes:
          'Credit scoring outputs are structured numeric decisions, not generative text, so hallucination risk is low. Bias monitoring dashboard is in place (quarterly fairness audits). Semantic regression testing (OC-RG-01) not applicable as system has no RAG layer. Content provenance logging not yet implemented — identified as a gap.',
        air_risk_ref: 'R326',
      },
      {
        question_id: 'tq-06',
        answer: 'partial',
        notes:
          'Traceable decision log in place for all decisions communicated to applicants. AI-disclosure text included in all decision letters per EU AI Act Art. 50. Adversary use of AI to spoof the LoanDecide input pipeline (e.g. fabricated payslips or synthetic bureau data) has been identified as an emerging risk but is not yet formally assessed.',
        air_risk_ref: 'R317',
      },
      {
        question_id: 'tq-07',
        answer: 'yes',
        notes:
          'Incident Response Playbook updated Q1 2026 to include GenAI-enhanced attack scenarios, model poisoning events, and AIML-specific incident categories (model drift, adversarial inputs, data exfiltration). Playbook reviewed by IT Security and Compliance. Last tabletop exercise: 2026-02-10.',
        air_risk_ref: 'R315',
      },
    ],

    // ── LexArch compiled articles ────────────────────────────────────────────
    lexarchResults: [
      {
        article_text:
          'EU AI Act Article 13 — Transparency and provision of information to deployers\n\nProviders of high-risk AI systems shall ensure that the systems are designed and developed in such a way as to ensure that their operation is sufficiently transparent to enable deployers to interpret the system\'s output and use it appropriately. An appropriate type and degree of transparency shall be ensured, with a view to achieving compliance with the relevant obligations of the provider and deployer set out in Section 3 of this Chapter.',
        layer: 'orchestration',
        constituent: 'output_integrity',
        control_name: 'Decision Explanation and Traceable Audit Trail',
        eoe_items: [
          'Explainability policy documenting output format and required explanation fields',
          'Template for applicant-facing decision letters with plain-language reasoning',
          'Traceable decision log specification — full causal chain per inference',
          'Transparency disclosure procedure for AI-assisted credit decisions',
        ],
        poe_items: [
          'Audit log export showing last 90 days of decisions with full reasoning chain (monthly)',
          'Sample review of 20 decision letters — explanation quality assessment (quarterly)',
          'Deployer training records — underwriters trained on interpreting model outputs (annually)',
        ],
        maturity_level: 'ML-3',
        thesis_ref: 'AIA Art. 13; ISO/IEC 12792 2025; TC260 algorithm filing',
        owasp_ref: '§3.11',
      },
      {
        article_text:
          'EU AI Act Article 15 — Accuracy, robustness and cybersecurity\n\nHigh-risk AI systems shall be designed and developed in such a way that they achieve, in the light of their intended purpose, an appropriate level of accuracy, robustness, and cybersecurity, and perform consistently in those respects throughout their lifecycle. They shall be resilient against attempts by unauthorised third parties to alter their use, outputs or performance by exploiting the system vulnerabilities.',
        layer: 'model',
        constituent: 'model_security',
        control_name: 'Model Robustness and Adversarial Hardening',
        eoe_items: [
          'Adversarial training methodology documentation per ISO/IEC TR 24029',
          'Model weight encryption and access control policy (AES-256 at rest, TLS 1.3 in transit)',
          'Third-party vendor security assessment — FinTech Decisioning Ltd (SOC 2 / ISO 27001)',
          'Robustness testing methodology — accuracy, fairness metrics, and drift detection',
        ],
        poe_items: [
          'Red-team exercise report with remediation sign-off (quarterly)',
          'Automated robustness test results — accuracy and fairness metrics per ISO/IEC TR 24029 (quarterly)',
          'Model drift monitoring dashboard — last 30 days (monthly)',
          'Model registry access log review (monthly)',
        ],
        maturity_level: 'ML-3',
        thesis_ref: 'AIA Art. 15; ISO/IEC TR 24029-1 2023; IEC 62443-4-2',
        owasp_ref: '§3.13',
      },
    ],

    // ── FRIA ─────────────────────────────────────────────────────────────────
    friaContext: {
      purpose_description:
        'LoanDecide v2 automates the initial credit assessment for retail loan applications. The system ingests applicant financial data, credit bureau scores, and behavioural signals to produce a creditworthiness score and a pass/refer/reject recommendation that is reviewed by a human underwriter before a final decision is issued to the applicant.',
      deployment_context:
        'Deployed within the bank\'s loan origination platform. Used by underwriting teams across three EU member states (Spain, Germany, France) and two US states (New York, California). The human review step is mandatory for all reject decisions; pass decisions above a confidence threshold may be auto-approved subject to compliance sign-off.',
      affected_populations:
        'Retail loan applicants including employed, self-employed, and gig economy workers. Special attention required for applicants in low-income brackets, those with thin credit files (immigrants, young adults), and applicants from groups historically subject to discriminatory lending practices.',
      geographic_scope:
        'European Union (Spain, Germany, France) and United States (New York, California). EU AI Act Annex III applies in full. US CFPB adverse action notice requirements apply.',
      operator_name: 'Global Retail Bank S.A.',
      assessor_name: 'Dr Elena Moreno, Chief Risk Officer',
      assessment_date: '2026-02-01',
      review_date: '2026-08-01',
      fria_team_composition:
        'Chief Risk Officer (lead), Data Science Director, Legal Counsel (EU AI Act), External DPA consultant, Consumer Finance Ombudsman representative, Independent fairness auditor (Deloitte AI Practice).',
      stakeholder_selection_methodology:
        'Stakeholders selected using the ECNL/DIHR FRIA Guide criteria: affected population representatives sourced via consumer finance NGO network; technical experts via professional body referral; regulators notified per Art. 27(4) obligation. Dissenting views from NGO representative documented and addressed in Section 5.',
    },
    friaDeployment: {
      recommendation: 'proceed_with_conditions',
      rationale:
        'The FRIA identified moderate to high risks related to algorithmic discrimination, data protection, and transparency. These risks are manageable through the mitigation measures documented in Phase 2. Deployment is approved subject to those mitigations being in place and monitored.',
      conditions:
        '1. Bias monitoring dashboard operational before go-live.\n2. Human review mandatory for all reject decisions.\n3. Explainability output required for every decision communicated to applicants.\n4. DPA notification submitted per GDPR Art. 36.\n5. Phase 4 monitoring plan active from day one of deployment.',
      approved_by: 'Dr Elena Moreno, Chief Risk Officer',
      approval_date: '2026-03-01',
      next_review_date: '2026-09-01',
      complaint_channel:
        'Dedicated complaints portal at bank.example.com/ai-complaints. Telephone helpline available during business hours. Written complaints accepted at any branch.',
      complaint_escalation:
        'Unresolved complaints escalated to the AI Governance Committee within 10 business days. Regulatory complaints forwarded to national competent authority and DPA where applicable.',
      complaint_tracking:
        'All complaints logged in the centralised CRM system. Monthly report to AI Governance Committee. Annual summary published in transparency report.',
      monitoring_what:
        'Approval rates and credit limits disaggregated by demographic proxies; explanation quality scores; data access logs; complaint volumes and resolution times.',
      monitoring_frequency: 'quarterly',
      monitoring_triggers:
        'Statistically significant disparity detected in approval rates; increase in unexplained decisions; data breach or security incident; regulatory enquiry; material model change.',
      monitoring_measures: [
        {
          area: 'Fairness and non-discrimination',
          what_monitored:
            'Disparate impact and decision outcomes across socio-economic groups (income level, employment type, credit history profiles).',
          method:
            'Statistical fairness testing, bias audits, and monitoring dashboards analysing approval rates and credit limits across groups.',
          frequency: 'quarterly',
          responsible_roles: 'Risk Analytics Team, Compliance Function.',
          trigger_for_action:
            'Detection of statistically significant disparities or deviation from defined fairness thresholds.',
          actions:
            'Model retraining, feature review, adjustment of decision thresholds, escalation to AI Governance Committee.',
        },
        {
          area: 'Transparency and explainability',
          what_monitored:
            'Availability and quality of explanations provided to applicants; effectiveness of appeal and review processes.',
          method:
            'Audit of explanation outputs, review of decision logs, analysis of user feedback and complaints.',
          frequency: 'quarterly',
          responsible_roles: 'Risk Operations Team, Customer Support, Compliance.',
          trigger_for_action:
            'Increase in complaints, unclear explanations, or failure to provide explanation outputs.',
          actions:
            'Improvement of explainability tools, staff training, refinement of communication processes.',
        },
        {
          area: 'Data protection and privacy',
          what_monitored:
            'Data access logs, data processing activities, third-party integrations, and security incidents.',
          method:
            'Continuous logging, anomaly detection systems, internal audits, and security monitoring tools.',
          frequency: 'continuous',
          responsible_roles: 'IT Security Team, Data Protection Officer (DPO).',
          trigger_for_action: 'Unauthorised access, anomalies, or data breaches.',
          actions:
            'Incident response procedures, access restriction, system patching, and regulatory notification where required.',
        },
        {
          area: 'Complaints and redress',
          what_monitored:
            'Volume, type, and resolution time of complaints and appeals related to AI-driven decisions.',
          method:
            'Centralised complaint tracking system and periodic review of appeal outcomes.',
          frequency: 'continuous',
          responsible_roles: 'Customer Support, Compliance.',
          trigger_for_action: 'Increase in complaints, recurring issues, or delays in resolution.',
          actions: 'Review of decision logic, process improvements, escalation to governance committee.',
        },
      ],
      governance_committee:
        'Cross-functional AI Governance Committee including Risk, Compliance, Legal, IT/MLOps, and Data Protection Officer (DPO). Chaired by Chief Risk Officer.',
      governance_frequency: 'quarterly',
      fria_review_cycle: 'six_months',
      fria_review_triggers:
        'Significant model changes or retraining\nIntroduction of new data sources or third-party integrations\nMonitoring identifies increased risk levels or unexpected impacts\nRegulatory or legal changes (EU AI Act updates, GDPR guidance)\nSignificant increase in complaints or incidents',
      residual_risk_overall: 'medium',
      residual_risk_justification:
        'After implementation of technical and organisational mitigation measures, remaining risks related to discrimination, transparency, and data protection are considered manageable but not fully eliminated. Residual risk remains due to inherent limitations of AI systems including potential bias in data, model opacity, and complexity of data processing ecosystems. Ongoing monitoring, human oversight, and governance controls ensure risks are continuously identified, assessed, and mitigated. Deployment is therefore acceptable provided all monitoring measures and mitigation controls remain active and effective.',
      methodology_notes:
        'Scenarios were identified based on sector-specific risk analysis of AI systems used in credit scoring and financial decision-making. This included review of known risks in similar deployed systems, alignment with the ECNL/DIHR FRIA Guide, and input from stakeholder consultations (affected persons, regulator, DPO, and independent expert). Both typical and worst-case scenarios were developed to reflect expected operation and potential cumulative or systemic risks.',
      methodology_limitations:
        'This assessment was conducted at a prototype/pre-deployment stage and does not yet include real-world performance data. Limitations include: dependence on assumed system behaviour and simulated use cases; limited availability of demographic data for full bias validation; absence of longitudinal monitoring data; prototype environment without full production infrastructure. These limitations will be addressed through continuous monitoring and periodic reassessment post-deployment.',
    },

    // ── ISO 42001 AIMS ────────────────────────────────────────────────────────
    iso42001: {
      scope_statement:
        'This AIMS covers the LoanDecide v2 AI credit-scoring system deployed by Global Retail Bank S.A. across EU member states (Spain, Germany, France) and US states (New York, California). Scope includes model development, vendor management, and runtime deployment of the XGBoost/neural network ensemble and its integration with Experian and Open Banking APIs.',
      org_role: 'deployer',
      aims_maturity: 'ML-3',
      last_internal_audit: '2026-01-20',
      next_review_date: '2026-07-20',
      soa: [
        {
          control_id: 'A.2.1',
          applicable: true,
          inclusion_reason: 'AI policy required for Annex III BFSI deployment — AIA Art. 9.',
          implementation_status: 'implemented',
          owner: 'Chief Risk Officer',
          evidence_refs: ['AI Policy v2.3 approved 2025-11-01', 'Board approval minutes 2025-11-01'],
          notes: 'Policy covers responsible AI development and EU AI Act obligations.',
        },
        {
          control_id: 'A.3.1',
          applicable: true,
          inclusion_reason: 'Governance roles required per ISO 42001 §5.3 and AIA Art. 14 human oversight.',
          implementation_status: 'implemented',
          owner: 'Chief Risk Officer',
          evidence_refs: ['RACI matrix v1.2 2026-01-10', 'AI Governance Committee ToR'],
          notes: 'Covers MLOps, Compliance, DPO, and senior management roles.',
        },
        {
          control_id: 'A.4.2',
          applicable: true,
          inclusion_reason: 'Competency requirements for underwriting staff using AI decision support.',
          implementation_status: 'implemented',
          owner: 'HR Director',
          evidence_refs: ['Competency framework rev 3 2025-12-01', 'Training completion records Q4 2025'],
          notes: null,
        },
        {
          control_id: 'A.5.1',
          applicable: true,
          inclusion_reason: 'FRIA process mandated under AIA Art. 27 for Annex III BFSI deployers.',
          implementation_status: 'implemented',
          owner: 'Chief Risk Officer',
          evidence_refs: ['FRIA methodology document v1.1', 'FRIA completed 2026-02-01'],
          notes: 'FRIA conducted prior to deployment per Art. 27 obligation.',
        },
        {
          control_id: 'A.5.2',
          applicable: true,
          inclusion_reason: 'Scenario-based impact assessment for discriminatory credit scoring risk.',
          implementation_status: 'implemented',
          owner: 'Risk Analytics Team',
          evidence_refs: ['FRIA scenarios and mitigations — Phases 1–2', 'Stakeholder consultation log 2026-01-20'],
          notes: 'Five scenarios assessed; discrimination and privacy risks rated medium.',
        },
        {
          control_id: 'A.6.1.1',
          applicable: true,
          inclusion_reason: 'Lifecycle management required for Annex III high-risk AI systems.',
          implementation_status: 'partial',
          owner: 'MLOps Lead',
          evidence_refs: ['AI system register entry: LoanDecide v2'],
          notes: 'Decommissioning procedure not yet formalised.',
        },
        {
          control_id: 'A.6.2.4',
          applicable: true,
          inclusion_reason: 'Model validation required before production deployment per AIA Art. 9.',
          implementation_status: 'implemented',
          owner: 'MLOps Lead',
          evidence_refs: ['Model validation report 2025-10-01', 'Robustness test results 2026-01-15'],
          notes: null,
        },
        {
          control_id: 'A.7.4',
          applicable: true,
          inclusion_reason: 'Technical documentation required per AIA Art. 11 for Annex III systems.',
          implementation_status: 'implemented',
          owner: 'Data Science Director',
          evidence_refs: ['EU AI Act Technical Dossier v1.0 2026-02-15'],
          notes: 'Includes model card, SBoM, and risk card.',
        },
        {
          control_id: 'A.8.1',
          applicable: true,
          inclusion_reason: 'Supplier management required for Experian and Open Banking API integrations.',
          implementation_status: 'partial',
          owner: 'Vendor Risk Manager',
          evidence_refs: ['Third-party assessment: FinTech Decisioning Ltd 2025-11-15', 'Experian API SLA'],
          notes: 'Open Banking API formal security assessment outstanding.',
        },
        {
          control_id: 'A.9.1',
          applicable: true,
          inclusion_reason: 'Responsible use obligations for credit scoring in BFSI context.',
          implementation_status: 'implemented',
          owner: 'Chief Risk Officer',
          evidence_refs: ['Responsible AI use policy 2025-11-01', 'Underwriter acceptable use training records'],
          notes: null,
        },
      ],
      clauses: [
        {
          clause_id: '4.1',
          status: 'compliant',
          answers: {
            'What are the key internal and external issues affecting AI in your organization?':
              'Internal: legacy credit infrastructure, data quality in bureau feeds. External: EU AI Act Annex III high-risk obligations, CFPB adverse action requirements, increasing regulatory scrutiny of algorithmic credit decisions.',
          },
          evidence: 'Context analysis documented in FRIA Phase 1; board risk register updated Q4 2025.',
          notes: 'Reviewed annually and updated when regulatory environment changes.',
        },
        {
          clause_id: '4.2',
          status: 'compliant',
          answers: {
            'Who are your key stakeholders and what are their needs regarding AI?':
              'Regulators (national competent authority, DPA), loan applicants (fairness, transparency), underwriting staff (usability, override tools), board (risk appetite, liability).',
          },
          evidence: 'Stakeholder register in FRIA process documentation; DPA pre-consultation completed.',
          notes: null,
        },
        {
          clause_id: '5.1',
          status: 'compliant',
          answers: {
            'How does leadership demonstrate commitment to the AIMS?':
              'Chief Risk Officer chairs AI Governance Committee, reviews quarterly. Board received AIMS briefing Q4 2025. AI policy approved at board level.',
          },
          evidence: 'AI Governance Committee ToR, board minutes 2025-11-01.',
          notes: null,
        },
        {
          clause_id: '6.1',
          status: 'in_progress',
          answers: {
            'How do you identify and address AI-related risks and opportunities?':
              'Risk identified via FRIA, OWASP threat model, and quarterly risk reviews. FRIA completed; continuous monitoring plan active.',
          },
          evidence: 'FRIA complete; risk register updated. Automated monitoring dashboard in deployment.',
          notes: 'Risk treatment plan for Open Banking API security assessment outstanding.',
        },
        {
          clause_id: '9.1',
          status: 'compliant',
          answers: {
            'How do you monitor, measure and evaluate AIMS performance?':
              'Quarterly fairness audits, monthly model drift monitoring, continuous security log review. AIMS KPIs presented to AI Governance Committee quarterly.',
          },
          evidence: 'Monitoring dashboard live; fairness audit Q4 2025 completed; KPI report template v1.0.',
          notes: null,
        },
      ],
    },
  },

  // ── DispatchAI Emergency ──────────────────────────────────────────────────
  {
    id: 'dispatchai',
    label: 'DispatchAI Emergency',
    description: 'Public sector emergency dispatch · High-risk · EU',
    system: {
      name: 'DispatchAI Emergency',
      purpose:
        'AI-assisted emergency call triage and dispatch recommendation system for municipal emergency services. Analyses 999/112 call audio and operator notes in real time to classify incident severity, recommend nearest resource dispatch, and flag high-risk caller profiles for immediate escalation.',
      sector: 'Public Sector & Government',
      deployment_type: 'type2',
      jurisdictions: ['eu'],
      layers: ['model', 'rag', 'orchestration', 'runtime'],
      base_model: 'claude-sonnet-4-6',
      embedding_model: 'text-embedding-3-large',
      vector_db: 'Pinecone',
      orchestration_framework: 'Custom dispatch integration layer',
      third_party_plugins: ['CAD system connector', 'National Incident Database feed'],
      vendor_name: 'Anthropic',
      vendor_assessment_status: 'Assessment complete — self-assessed',
      vendor_last_audit: '2025-10-01',
      fria_opted_in: true,
    },

    evidenceChecked: [
      'DG-MD-01', 'DG-MD-02', 'DG-MD-03',
      'MS-MD-01', 'MS-MD-02',
      'DG-RG-01', 'DG-RG-03',
      'MS-RG-01',
      'OC-RG-01',
      'DG-OR-01', 'OC-OR-01', 'HO-OR-01',
      'DG-RT-01', 'MS-RT-01', 'HO-RT-02',
      'HO-TR-01',
      'EF-TR-01',
    ],
    evidenceDates: [
      { control_id: 'MS-RT-01', last_tested: '2026-02-01' },
      { control_id: 'OC-RG-01', last_tested: '2026-01-15' },
    ],

    threatModel: [
      {
        question_id: 'tq-01',
        answer: 'partial',
        notes:
          'Input sanitisation procedure (MS-RG-01) covers RAG queries. Prompt injection controls for the Claude API layer are in progress — firewall configuration not yet complete.',
        air_risk_ref: 'R317',
      },
      {
        question_id: 'tq-02',
        answer: 'yes',
        notes:
          'CAD system connector and National Incident Database feed use TLS 1.3. API gateway enforces JWT authentication on all inbound calls from the dispatch integration layer.',
        air_risk_ref: 'R315',
      },
      {
        question_id: 'tq-03',
        answer: 'partial',
        notes:
          'RACI matrix defines roles and access levels. DLP monitoring not yet implemented for this system — flagged as a priority gap given sensitivity of emergency call data.',
        air_risk_ref: 'R342',
      },
      {
        question_id: 'tq-04',
        answer: 'yes',
        notes:
          'System uses Anthropic API (Type 2 deployment) — model weights are not held by the operator. Third-party vendor assessment confirms Anthropic security posture. API keys rotated quarterly.',
        air_risk_ref: 'R316',
      },
      {
        question_id: 'tq-05',
        answer: 'partial',
        notes:
          'RAG grounding reduces hallucination risk for incident classification. Semantic regression test log (OC-RG-01) in place. Hallucination/refusal rate dashboard not yet operational.',
        air_risk_ref: 'R326',
      },
      {
        question_id: 'tq-06',
        answer: 'unknown',
        notes:
          'AI-enabled adversarial attacks targeting emergency dispatch (e.g. spoofed incident reports) have not yet been formally assessed. Escalated to Information Security team for Q2 2026 threat assessment.',
        air_risk_ref: 'R317',
      },
      {
        question_id: 'tq-07',
        answer: 'partial',
        notes:
          'Existing IR playbook covers general IT incidents. GenAI-specific incident scenarios (model degradation, adversarial inputs to triage classification) have not yet been added. Update scheduled for Q2 2026.',
        air_risk_ref: 'R315',
      },
    ],

    lexarchResults: [
      {
        article_text:
          'EU AI Act Article 14 — Human oversight\n\nHigh-risk AI systems shall be designed and developed in such a way, including with appropriate human-machine interface tools, that they can be effectively overseen by natural persons during the period in which they are in use. In order to implement point 1, high-risk AI systems shall be provided with appropriate human oversight measures.',
        layer: 'orchestration',
        constituent: 'human_oversight',
        control_name: 'Human-in-the-Loop Dispatch Override and Escalation',
        eoe_items: [
          'HITL intervention procedure documenting override and escalation workflow',
          'RACI matrix for emergency dispatch AI governance roles',
          'Fail-safe deactivation protocol — manual dispatch fallback procedure',
          'Operator training programme for AI-assisted triage decisions',
        ],
        poe_items: [
          'HITL intervention logs with timestamps — all operator overrides (monthly)',
          'Supervisor escalation logs for high-risk caller flags (monthly)',
          'TEVV testing schedule — accuracy and response time benchmarks (quarterly)',
        ],
        maturity_level: 'ML-2',
        thesis_ref: 'AIA Art. 14; ISO/IEC 42001 §8; NIST AI 600-1',
        owasp_ref: '§3.4',
      },
    ],

    friaContext: {
      purpose_description:
        'DispatchAI Emergency assists 999/112 call operators by automatically classifying incoming emergency calls by incident type and severity, recommending the nearest available resource for dispatch, and surfacing relevant historical incident data. All dispatch decisions remain with human operators; the system provides decision support only.',
      deployment_context:
        'Deployed in the Regional Emergency Control Centre, operating 24/7. System is used by all frontline call operators (approx. 120 staff). High-risk flag alerts are escalated to the duty supervisor. The system has no autonomous dispatch capability — it cannot contact emergency services or modify dispatch records without operator confirmation.',
      affected_populations:
        'All persons who contact the emergency services within the deployment region. Heightened attention required for: callers in mental health crisis (who may be disproportionately affected by misclassification), non-native language speakers (audio analysis accuracy varies by accent), domestic violence callers (where third-party obstruction may affect signal quality).',
      geographic_scope:
        'Single EU member state (Spain). EU AI Act Annex III Art. 6(2) applies as a public sector high-risk use case. GDPR Art. 9 applies to special category data processed during calls (health status, criminal history).',
      operator_name: 'Ministry of Interior — Emergency Services Directorate',
      assessor_name: 'Carmen Lozano, Head of Digital Transformation',
      assessment_date: '2026-01-15',
      review_date: '2026-07-15',
      fria_team_composition:
        'Head of Digital Transformation (lead), Legal Directorate (EU AI Act compliance), Regional DPA liaison, Emergency services union representative, Mental health charity consultant, Independent technical auditor.',
      stakeholder_selection_methodology:
        'Selection based on ECNL/DIHR FRIA Guide Phase 1 criteria. Affected population representatives selected via established relationships with civil society partners. DPA consulted per GDPR Art. 36 prior consultation requirement. Emergency services union consulted under national collective agreement obligations.',
    },
  },

  // ── COMPASS OS ────────────────────────────────────────────────────────────
  {
    id: 'compassos',
    label: 'COMPASS OS',
    description: 'AI governance tool · Limited risk · EU',
    system: {
      name: 'COMPASS OS — Proof of Concept',
      purpose:
        'AI governance and compliance automation platform. Operationalises the COMPASS thesis framework to map regulatory obligations across EU AI Act, NIST AI RMF, and China GB/T 45654-2025 to technical controls. Generates compliance evidence dossiers and fundamental rights impact assessments for AI system operators.',
      sector: 'Legal & Compliance',
      deployment_type: 'type2',
      jurisdictions: ['eu'],
      layers: ['model', 'orchestration', 'runtime'],
      base_model: 'claude-sonnet-4-6',
      embedding_model: null,
      vector_db: null,
      orchestration_framework: 'Next.js server actions + Supabase',
      third_party_plugins: null,
      vendor_name: 'Anthropic',
      vendor_assessment_status: 'Assessment complete — self-assessed',
      vendor_last_audit: '2026-01-01',
      fria_opted_in: false,
    },

    evidenceChecked: [
      'DG-MD-01', 'DG-MD-02',
      'MS-MD-01', 'MS-MD-02', 'MS-MD-03',
      'DG-OR-01', 'OC-OR-01',
      'HO-OR-01',
      'DG-RT-01',
      'HO-RT-02',
    ],

    threatModel: [
      {
        question_id: 'tq-01',
        answer: 'yes',
        notes:
          'LexArch server action validates and sanitises all article text before passing to the Claude API. System prompt enforces JSON-only output. No user-controlled system prompt injection vector.',
        air_risk_ref: 'R317',
      },
      {
        question_id: 'tq-02',
        answer: 'yes',
        notes:
          'Supabase connections use TLS. Anthropic API calls use HTTPS. NEXT_PUBLIC_SUPABASE_ANON_KEY is scoped to RLS-protected tables. ANTHROPIC_API_KEY is server-side only — never exposed to client.',
        air_risk_ref: 'R315',
      },
      {
        question_id: 'tq-03',
        answer: 'partial',
        notes:
          'Single-user prototype — formal insider threat programme not yet applicable. DLP monitoring not in place. As this scales to multi-user, acceptable use policy and access controls will be required.',
        air_risk_ref: 'R342',
      },
      {
        question_id: 'tq-04',
        answer: 'yes',
        notes:
          'COMPASS OS does not hold model weights — uses Anthropic API (Type 2). API key stored as Vercel environment variable. Model EULA reviewed — Anthropic usage policy permits governance tooling.',
        air_risk_ref: 'R316',
      },
      {
        question_id: 'tq-05',
        answer: 'partial',
        notes:
          'LexArch uses structured JSON output with strict schema validation. Hallucination in compiled controls is mitigated by post-generation human review. No automated semantic regression testing in place.',
        air_risk_ref: 'R326',
      },
      {
        question_id: 'tq-06',
        answer: 'yes',
        notes:
          'COMPASS OS generates governance artifacts — no customer-facing AI outputs that could be spoofed. Transparency reports procedure (OC-OR-01) documents that all outputs are AI-assisted. Low attack surface for social engineering.',
        air_risk_ref: 'R317',
      },
      {
        question_id: 'tq-07',
        answer: 'partial',
        notes:
          'Basic incident response documented in HO-RT-02. GenAI-specific scenarios (e.g. prompt injection corrupting a LexArch compilation) not yet formally documented. Update planned before v1.0 production release.',
        air_risk_ref: 'R315',
      },
    ],

    lexarchResults: [
      {
        article_text:
          'EU AI Act Article 50 — Transparency obligations for providers and deployers of certain AI systems\n\nProviders of AI systems, including GPAI systems, intended to interact directly with natural persons shall design and develop those systems in such a way that the natural persons concerned are informed that they are interacting with an AI system.',
        layer: 'orchestration',
        constituent: 'output_integrity',
        control_name: 'AI Disclosure and Transparency Labelling',
        eoe_items: [
          'Transparency reports procedure — AI output disclosure policy',
          'UI disclosure text confirming LexArch outputs are AI-generated',
          'Model card documenting intended use and limitations of LexArch compiler',
        ],
        poe_items: [
          'Audit sample of LexArch outputs reviewed for disclosure compliance (quarterly)',
          'Content provenance logs confirming AI-generated label on all compiled articles (monthly)',
        ],
        maturity_level: 'ML-2',
        thesis_ref: 'AIA Art. 50; ISO/IEC 12792 2025',
        owasp_ref: '§3.11',
      },
    ],
  },
]
