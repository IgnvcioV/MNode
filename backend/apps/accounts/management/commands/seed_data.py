from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from apps.condominios.models import Condominio, Ubicacion
from apps.productos.models import Producto
from apps.maquinas.models import Maquina
from apps.mantenimiento.models import Mantenimiento, PiezaMantenimiento
from apps.iot.models import DatoIoT
from common.enums import RolUsuario, TipoMaquina, EstadoMaquina, CategoriaProducto

User = get_user_model()


class Command(BaseCommand):
    help = "Puebla la base de datos con datos iniciales de prueba"

    def handle(self, *args, **options):
        self.stdout.write("Creando datos de prueba...")

        # Super admin
        if not User.objects.filter(username="admin").exists():
            admin = User.objects.create_superuser(
                username="admin",
                email="admin@vendomanager.cl",
                password="admin123",
                rol=RolUsuario.ADMIN.value,
                first_name="Admin",
                last_name="VendoManager",
            )
            self.stdout.write(f"  ✓ Admin creado: {admin}")

        # Técnico
        if not User.objects.filter(username="tecnico1").exists():
            tecnico = User.objects.create_user(
                username="tecnico1",
                email="tecnico1@vendomanager.cl",
                password="tecnico123",
                rol=RolUsuario.TECNICO.value,
                first_name="Carlos",
                last_name="Muñoz",
                telefono="+56912345678",
            )
            self.stdout.write(f"  ✓ Técnico creado: {tecnico}")

        # Condominios
        data_condominios = [
            {"nombre": "Edificio Parque Arauco", "rut": "76.123.456-7",
             "direccion": "Av. Kennedy 5413, Las Condes", "comuna": "Las Condes"},
            {"nombre": "Condominio Los Alerces", "rut": "76.234.567-8",
             "direccion": "Los Alerces 1234, Ñuñoa", "comuna": "Ñuñoa"},
            {"nombre": "Edificio Costanera Center", "rut": "76.345.678-9",
             "direccion": "Av. Andrés Bello 2425, Providencia", "comuna": "Providencia"},
        ]
        condominios = []
        for data in data_condominios:
            cond, created = Condominio.objects.get_or_create(rut=data["rut"], defaults=data)
            if created:
                self.stdout.write(f"  ✓ Condominio creado: {cond.nombre}")
            condominios.append(cond)

        # Ubicaciones
        data_ubicaciones = [
            {"condominio": condominios[0], "nombre": "Lobby Principal",
             "area": "Lobby", "nivel_riesgo": "bajo", "tiene_camaras": True},
            {"condominio": condominios[0], "nombre": "Gimnasio Piso 3",
             "area": "Gimnasio", "piso": "3", "nivel_riesgo": "bajo", "tiene_camaras": True},
            {"condominio": condominios[1], "nombre": "Salón de Eventos",
             "area": "Salón de eventos", "nivel_riesgo": "bajo", "tiene_camaras": True},
            {"condominio": condominios[1], "nombre": "Terraza Piscina",
             "area": "Terraza", "nivel_riesgo": "medio", "tiene_camaras": False},
            {"condominio": condominios[2], "nombre": "Piso 12 - Oficinas",
             "area": "Oficinas", "piso": "12", "nivel_riesgo": "bajo", "tiene_camaras": True},
        ]
        ubicaciones = []
        for data in data_ubicaciones:
            ub, created = Ubicacion.objects.get_or_create(
                condominio=data["condominio"], nombre=data["nombre"],
                defaults=data,
            )
            if created:
                self.stdout.write(f"  ✓ Ubicación creada: {ub}")
            ubicaciones.append(ub)

        # Productos
        data_productos = [
            {"nombre": "Coca-Cola 350ml", "categoria": "bebidas", "precio_venta": 1500, "sku": "COC-001"},
            {"nombre": "Papas Lays 120g", "categoria": "snacks", "precio_venta": 1200, "sku": "LAY-001"},
            {"nombre": "Agua Mineral 500ml", "categoria": "bebidas", "precio_venta": 1000, "sku": "AGU-001"},
            {"nombre": "Barra Cereal 30g", "categoria": "saludable", "precio_venta": 800, "sku": "BAR-001"},
            {"nombre": "Sándwich Jamón Queso", "categoria": "sandwiches", "precio_venta": 3500, "sku": "SAN-001"},
            {"nombre": "Café Americano", "categoria": "cafes", "precio_venta": 2000, "sku": "CAF-001"},
            {"nombre": "Jugo Natural 350ml", "categoria": "bebidas", "precio_venta": 1800, "sku": "JUG-001"},
            {"nombre": "Chocolate 50g", "categoria": "snacks", "precio_venta": 1100, "sku": "CHO-001"},
        ]
        for data in data_productos:
            prod, created = Producto.objects.get_or_create(sku=data["sku"], defaults=data)
            if created:
                self.stdout.write(f"  ✓ Producto creado: {prod.nombre}")

        # Máquinas
        data_maquinas = [
            {"tipo": "combo", "modelo": "VendoMax 3000", "ubicacion": ubicaciones[0],
             "numero_serie": "VM-001-2024", "estado": "activa", "capacidad_total": 30},
            {"tipo": "coffee", "modelo": "CafePro XS", "ubicacion": ubicaciones[0],
             "numero_serie": "CP-001-2024", "estado": "activa", "capacidad_total": 20},
            {"tipo": "vending_snacks", "modelo": "SnackMate 200", "ubicacion": ubicaciones[2],
             "numero_serie": "SM-001-2024", "estado": "activa", "capacidad_total": 25},
            {"tipo": "vending_bebidas", "modelo": "DrinkCool 500", "ubicacion": ubicaciones[3],
             "numero_serie": "DC-001-2024", "estado": "activa", "capacidad_total": 30},
            {"tipo": "combo", "modelo": "VendoMax 3000", "ubicacion": ubicaciones[4],
             "numero_serie": "VM-002-2024", "estado": "en_mantenimiento", "capacidad_total": 30},
        ]
        for data in data_maquinas:
            maq, created = Maquina.objects.get_or_create(
                numero_serie=data["numero_serie"], defaults=data,
            )
            if created:
                self.stdout.write(f"  ✓ Máquina creada: {maq}")

        # Mantenimientos de ejemplo
        tecnico = User.objects.filter(rol=RolUsuario.TECNICO.value).first()
        if tecnico:
            maquinas = list(Maquina.objects.all()[:3])
            hoy = timezone.now()

            data_mantenimientos = [
                {
                    "maquina": maquinas[0],
                    "tipo": "preventivo",
                    "prioridad": "media",
                    "titulo": "Mantenimiento preventivo mensual",
                    "descripcion": "Revisión general de componentes, limpieza de dispensadores y verificación de temperatura.",
                    "fecha_programada": hoy + timezone.timedelta(days=2),
                    "asignado_a": tecnico,
                    "estado": "programado",
                    "duracion_estimada": 60,
                },
                {
                    "maquina": maquinas[0],
                    "tipo": "correctivo",
                    "prioridad": "alta",
                    "titulo": "Reparación dispensador atascado",
                    "descripcion": "El slot #7 está atascado desde ayer. Se necesita revisión urgente del mecanismo.",
                    "fecha_programada": hoy + timezone.timedelta(hours=3),
                    "asignado_a": None,
                    "estado": "programado",
                    "duracion_estimada": 30,
                },
                {
                    "maquina": maquinas[1],
                    "tipo": "preventivo",
                    "prioridad": "baja",
                    "titulo": "Limpieza de filtros Café",
                    "descripcion": "Cambio de filtros de agua y limpieza del sistema de preparación.",
                    "fecha_programada": hoy + timezone.timedelta(days=7),
                    "asignado_a": tecnico,
                    "estado": "programado",
                    "duracion_estimada": 45,
                },
                {
                    "maquina": maquinas[2],
                    "tipo": "emergencia",
                    "prioridad": "alta",
                    "titulo": "Máquina no enciende",
                    "descripcion": "La máquina dejó de funcionar completamente. Posible falla eléctrica.",
                    "fecha_programada": hoy - timezone.timedelta(hours=4),
                    "asignado_a": tecnico,
                    "estado": "en_progreso",
                    "fecha_inicio": hoy - timezone.timedelta(hours=3),
                    "duracion_estimada": 120,
                },
                {
                    "maquina": maquinas[2],
                    "tipo": "preventivo",
                    "prioridad": "media",
                    "titulo": "Mantenimiento trimestral",
                    "descripcion": "Revisión completa del sistema de refrigeración y dispensadores.",
                    "fecha_programada": hoy - timezone.timedelta(days=5),
                    "asignado_a": tecnico,
                    "estado": "completado",
                    "fecha_inicio": hoy - timezone.timedelta(days=5),
                    "fecha_completado": hoy - timezone.timedelta(days=5, hours=2),
                    "resultado": "exitoso",
                    "notas_resolucion": "Todo en orden. Se reemplazó un sello de goma en el dispensador de bebidas.",
                    "costo_repuestos": 5000,
                    "costo_mano_obra": 35000,
                    "duracion_estimada": 90,
                },
            ]
            for data in data_mantenimientos:
                manto, created = Mantenimiento.objects.get_or_create(
                    maquina=data["maquina"],
                    titulo=data["titulo"],
                    defaults=data,
                )
                if created:
                    self.stdout.write(f"  ✓ Mantenimiento creado: {manto.titulo}")
                    # Agregar piezas de ejemplo para el completado
                    if manto.estado == "completado":
                        PiezaMantenimiento.objects.create(
                            mantenimiento=manto,
                            nombre="Sello de goma dispensador",
                            cantidad=1,
                            costo_unitario=5000,
                            proveedor="Repuestos Vending Chile",
                        )

        # IoT: habilitar IoT en máquinas y crear telemetría simulada
        maquinas_iot = Maquina.objects.filter(activo=True)[:3]
        for i, maq in enumerate(maquinas_iot):
            maq.iot_habilitado = True
            maq.iot_identificador = f"vm-{i+1}-{maq.id}"
            maq.save(update_fields=["iot_habilitado", "iot_identificador"])
            self.stdout.write(f"  ✓ IoT habilitado en: {maq.numero_serie}")

            # Generar telemetría de las últimas 48h
            ahora = timezone.now()
            for h in range(48):
                timestamp = ahora - timezone.timedelta(hours=h)
                # Simular temperatura con variación
                temp_base = 22.0 + (i * 2.0)  # cada máquina con temp base diferente
                temp_variacion = (h % 6) * 0.5  # variación cíclica
                DatoIoT.objects.create(
                    maquina=maq,
                    temperatura=round(temp_base + temp_variacion, 1),
                    humedad=round(50.0 + (i * 5) + (h % 3), 1),
                    puerta_abierta=(h % 48 == 0),  # puerta abierta 1 vez al día
                    vibracion=round(0.5 + (i * 0.2), 2),
                    voltaje=round(220.0 + (i * 0.5), 1),
                    codigos_error=[] if h > 3 else ["ERR_TEMP_SENSOR"],
                    senal_wifi=round(-60 - (i * 5)),
                    bateria_respaldo=max(0, 100 - i * 10 - h // 2),
                    recibido_en=timestamp,
                    procesado=True,
                )
            self.stdout.write(f"  ✓ 48 datos IoT generados para {maq.numero_serie}")

        self.stdout.write(self.style.SUCCESS("✅ Datos de prueba creados exitosamente!"))
