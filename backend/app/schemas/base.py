"""
All API schemas inherit CamelModel so JSON on the wire is camelCase
(matching `frontend/src/types/index.ts`) while Python code stays snake_case.
"""
from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )
