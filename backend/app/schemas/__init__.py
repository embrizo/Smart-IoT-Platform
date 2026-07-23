"""รวม export ของ Pydantic schema ทุกตัว"""
from app.schemas.customer import CustomerCreate, CustomerOut, CustomerUpdate
from app.schemas.factory import FactoryCreate, FactoryOut, FactoryUpdate
from app.schemas.machine import MachineCreate, MachineOut, MachineUpdate
from app.schemas.production_line import (
    ProductionLineCreate,
    ProductionLineOut,
    ProductionLineUpdate,
)
from app.schemas.ingest import UploadResultOut
from app.schemas.reading import ReadingOut, SensorStatsOut
from app.schemas.sensor import SensorCreate, SensorOut, SensorUpdate

__all__ = [
    "CustomerCreate", "CustomerUpdate", "CustomerOut",
    "FactoryCreate", "FactoryUpdate", "FactoryOut",
    "ProductionLineCreate", "ProductionLineUpdate", "ProductionLineOut",
    "MachineCreate", "MachineUpdate", "MachineOut",
    "SensorCreate", "SensorUpdate", "SensorOut",
    "ReadingOut", "SensorStatsOut",
    "UploadResultOut",
]
