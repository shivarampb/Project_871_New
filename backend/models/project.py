from pydantic import BaseModel

class ProjectInfo(BaseModel):
    project_name: str = ""
    aircraft_type: str = ""
    dal_level: str = "A"          # A | B | C | D | E
    dev_org: str = "Data Patterns (India) Limited"
    cert_authority: str = "CEMILAC"
    version: str = "1.0"
    spm_name: str = ""
    sqa_name: str = ""
    der_name: str = ""
    description: str = ""
    programming_language: str = ""
    rtos: str = ""
    compiler: str = ""
    processor: str = ""
    hardware_ref: str = ""
    additional_context: str = ""   # Free-form extra project details from wizard

    def to_legacy_dict(self) -> dict:
        """Convert to the format expected by doc_builder."""
        return {
            "projectName": self.project_name,
            "aircraftType": self.aircraft_type,
            "dalLevel": self.dal_level,
            "devOrg": self.dev_org,
            "certAuthority": self.cert_authority,
            "version": self.version,
            "spmName": self.spm_name,
            "sqaName": self.sqa_name,
            "derName": self.der_name,
            "description": self.description,
            "programmingLanguage": self.programming_language,
            "rtos": self.rtos,
            "compiler": self.compiler,
            "processor": self.processor,
            "hardwareRef": self.hardware_ref,
        }
