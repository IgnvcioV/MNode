from enum import Enum


class TipoMaquina(Enum):
    VENDING_SNACKS = "vending_snacks"
    VENDING_BEBIDAS = "vending_bebidas"
    COFFEE = "coffee"
    COMBO = "combo"
    ESPECIAL = "especial"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class EstadoMaquina(Enum):
    ACTIVA = "activa"
    EN_MANTENIMIENTO = "en_mantenimiento"
    FUERA_DE_SERVICIO = "fuera_de_servicio"
    PENDIENTE_INSTALACION = "pendiente_instalacion"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class TipoMantenimiento(Enum):
    PREVENTIVO = "preventivo"
    CORRECTIVO = "correctivo"
    EMERGENCIA = "emergencia"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class EstadoMantenimiento(Enum):
    PROGRAMADO = "programado"
    EN_PROGRESO = "en_progreso"
    COMPLETADO = "completado"
    CANCELADO = "cancelado"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class ResultadoMantenimiento(Enum):
    EXITOSO = "exitoso"
    PARCIAL = "parcial"
    FALLIDO = "fallido"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class TipoCambioInventario(Enum):
    VENTA = "venta"
    REABASTECIMIENTO = "reabastecimiento"
    RETIRO = "retiro"
    AJUSTE = "ajuste"
    AVERIA = "averia"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class FuenteCambio(Enum):
    MANUAL = "manual"
    IOT = "iot"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class CategoriaProducto(Enum):
    SNACKS = "snacks"
    BEBIDAS = "bebidas"
    CAFES = "cafes"
    SANDWICHES = "sandwiches"
    SALUDABLE = "saludable"
    OTROS = "otros"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class NivelRiesgo(Enum):
    BAJO = "bajo"
    MEDIO = "medio"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class RolUsuario(Enum):
    ADMIN = "admin"
    TECNICO = "tecnico"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class SeveridadAlerta(Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]


class TipoAlerta(Enum):
    STOCK_BAJO = "stock_bajo"
    STOCK_CRITICO = "stock_critico"
    TEMPERATURA_ALTA = "temperatura_alta"
    PUERTA_ABIERTA = "puerta_abierta"
    ERROR_IOT = "error_iot"
    MANTENIMIENTO_ATRASADO = "mantenimiento_atrasado"
    MAQUINA_DESCONECTADA = "maquina_desconectada"
    VANDALISMO_SOSPECHA = "vandalismo_sospecha"

    @classmethod
    def choices(cls):
        return [(tag.value, tag.name.replace("_", " ").title()) for tag in cls]
