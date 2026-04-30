export interface ProjectInfo {
  project_name: string
  aircraft_type: string
  dal_level: 'A' | 'B' | 'C' | 'D' | 'E'
  dev_org: string
  cert_authority: string
  version: string
  spm_name: string
  sqa_name: string
  der_name: string
  description: string
  programming_language: string
  rtos: string
  compiler: string
  processor: string
  hardware_ref: string
  additional_context: string
}

export const defaultProjectInfo = (): ProjectInfo => ({
  project_name: '',
  aircraft_type: '',
  dal_level: 'A',
  dev_org: 'Data Patterns (India) Limited',
  cert_authority: 'CEMILAC',
  version: '1.0',
  spm_name: '',
  sqa_name: '',
  der_name: '',
  description: '',
  programming_language: '',
  rtos: '',
  compiler: '',
  processor: '',
  hardware_ref: '',
  additional_context: '',
})
