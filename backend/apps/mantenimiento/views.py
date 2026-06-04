from rest_framework import viewsets, status, parsers
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.db import transaction
from django.db.models import Count, Q
from datetime import timedelta

from django.contrib.auth import get_user_model
from .models import (
    Mantenimiento, PiezaMantenimiento, ImagenMantenimiento,
    NotaMantenimiento, MantenimientoProgramado,
)
from .serializers import (
    MantenimientoListSerializer, MantenimientoDetailSerializer,
    MantenimientoCreateSerializer, MantenimientoCompletarSerializer,
    CalendarMantenimientoSerializer, PiezaMantenimientoSerializer,
    ImagenMantenimientoSerializer, NotaMantenimientoSerializer,
    MantenimientoProgramadoSerializer,
)
from common.permissions import IsAdminOrReadOnly
from common.enums import EstadoMantenimiento

User = get_user_model()


class MantenimientoViewSet(viewsets.ModelViewSet):
    queryset = Mantenimiento.objects.select_related(
        "maquina__ubicacion__condominio",
        "asignado_a",
        "completado_por",
    ).prefetch_related(
        "piezas", "imagenes", "notas__usuario",
    ).all()
    permission_classes = (IsAdminOrReadOnly,)
    filterset_fields = ["estado", "tipo", "prioridad", "maquina", "asignado_a"]

    def get_serializer_class(self):
        if self.action == "list":
            return MantenimientoListSerializer
        elif self.action == "create":
            return MantenimientoCreateSerializer
        return MantenimientoDetailSerializer

    def perform_create(self, serializer):
        mantenimiento = serializer.save()
        # Crear nota de creación
        NotaMantenimiento.objects.create(
            mantenimiento=mantenimiento,
            usuario=self.request.user,
            contenido=f"Mantenimiento {mantenimiento.get_tipo_display()} programado para {mantenimiento.fecha_programada.strftime('%d/%m/%Y %H:%M')}",
            tipo="comentario",
        )

    def perform_update(self, serializer):
        mantenimiento = serializer.save()
        # Log de cambio si el estado cambió
        if "estado" in serializer.validated_data:
            NotaMantenimiento.objects.create(
                mantenimiento=mantenimiento,
                usuario=self.request.user,
                contenido=f"Estado cambiado a: {mantenimiento.get_estado_display()}",
                tipo="cambio_estado",
            )

    # ─── Acciones de flujo ─────────────────────────────────

    @action(detail=True, methods=["patch"])
    def iniciar(self, request, pk=None):
        mantenimiento = self.get_object()
        if mantenimiento.estado != EstadoMantenimiento.PROGRAMADO.value:
            return Response(
                {"error": "Solo se pueden iniciar mantenimientos programados"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        mantenimiento.estado = EstadoMantenimiento.EN_PROGRESO.value
        mantenimiento.fecha_inicio = timezone.now()
        mantenimiento.save(update_fields=["estado", "fecha_inicio"])

        NotaMantenimiento.objects.create(
            mantenimiento=mantenimiento,
            usuario=request.user,
            contenido="Mantenimiento iniciado",
            tipo="cambio_estado",
        )
        return Response(MantenimientoDetailSerializer(mantenimiento).data)

    @action(detail=True, methods=["patch"])
    def completar(self, request, pk=None):
        mantenimiento = self.get_object()
        if mantenimiento.estado != EstadoMantenimiento.EN_PROGRESO.value:
            return Response(
                {"error": "Solo se pueden completar mantenimientos en progreso"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = MantenimientoCompletarSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            mantenimiento.estado = EstadoMantenimiento.COMPLETADO.value
            mantenimiento.fecha_completado = timezone.now()
            mantenimiento.completado_por = request.user
            mantenimiento.resultado = serializer.validated_data["resultado"]
            mantenimiento.notas_resolucion = serializer.validated_data.get("notas_resolucion", "")
            mantenimiento.costo_repuestos = serializer.validated_data.get("costo_repuestos", 0)
            mantenimiento.costo_mano_obra = serializer.validated_data.get("costo_mano_obra", 0)
            mantenimiento.save()

            # Crear piezas si se enviaron
            for pieza_data in serializer.validated_data.get("piezas", []):
                PiezaMantenimiento.objects.create(
                    mantenimiento=mantenimiento,
                    **pieza_data,
                )

            NotaMantenimiento.objects.create(
                mantenimiento=mantenimiento,
                usuario=request.user,
                contenido=f"Mantenimiento completado: {mantenimiento.get_resultado_display()}",
                tipo="cierre",
            )

        return Response(MantenimientoDetailSerializer(mantenimiento).data)

    @action(detail=True, methods=["patch"])
    def cancelar(self, request, pk=None):
        mantenimiento = self.get_object()
        if mantenimiento.estado in [EstadoMantenimiento.COMPLETADO.value, EstadoMantenimiento.CANCELADO.value]:
            return Response(
                {"error": "No se puede cancelar un mantenimiento ya completado o cancelado"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        motivo = request.data.get("motivo", "Cancelado por el usuario")
        mantenimiento.estado = EstadoMantenimiento.CANCELADO.value
        mantenimiento.notas_resolucion = motivo
        mantenimiento.save(update_fields=["estado", "notas_resolucion"])

        NotaMantenimiento.objects.create(
            mantenimiento=mantenimiento,
            usuario=request.user,
            contenido=f"Mantenimiento cancelado: {motivo}",
            tipo="cambio_estado",
        )
        return Response(MantenimientoDetailSerializer(mantenimiento).data)

    @action(detail=True, methods=["post"])
    def asignar(self, request, pk=None):
        mantenimiento = self.get_object()
        tecnico_id = request.data.get("tecnico_id")
        if not tecnico_id:
            return Response({"error": "tecnico_id requerido"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            tecnico = User.objects.get(pk=tecnico_id, rol="tecnico")
        except User.DoesNotExist:
            return Response({"error": "Técnico no encontrado"}, status=status.HTTP_404_NOT_FOUND)

        mantenimiento.asignado_a = tecnico
        mantenimiento.save(update_fields=["asignado_a"])

        NotaMantenimiento.objects.create(
            mantenimiento=mantenimiento,
            usuario=request.user,
            contenido=f"Asignado a: {tecnico.get_full_name()}",
            tipo="cambio_estado",
        )
        return Response(MantenimientoDetailSerializer(mantenimiento).data)

    # ─── Endpoints de consulta ──────────────────────────────

    @action(detail=False)
    def proximos(self, request):
        proximos = self.get_queryset().filter(
            estado=EstadoMantenimiento.PROGRAMADO.value,
            fecha_programada__gte=timezone.now(),
        ).order_by("fecha_programada")[:20]
        return Response(MantenimientoListSerializer(proximos, many=True).data)

    @action(detail=False)
    def calendario(self, request):
        """Endpoint para el calendario mensual."""
        year = int(request.query_params.get("year", timezone.now().year))
        month = int(request.query_params.get("month", timezone.now().month))

        mantenimientos = self.get_queryset().filter(
            fecha_programada__year=year,
            fecha_programada__month=month,
        ).order_by("fecha_programada")

        serializer = CalendarMantenimientoSerializer(mantenimientos, many=True)
        return Response(serializer.data)

    @action(detail=False)
    def resumen(self, request):
        """Resumen de mantenimientos para el dashboard."""
        ahora = timezone.now()
        return Response({
            "pendientes": Mantenimiento.objects.filter(
                estado=EstadoMantenimiento.PROGRAMADO.value,
                fecha_programada__gte=ahora,
            ).count(),
            "en_progreso": Mantenimiento.objects.filter(
                estado=EstadoMantenimiento.EN_PROGRESO.value,
            ).count(),
            "completados_mes": Mantenimiento.objects.filter(
                estado=EstadoMantenimiento.COMPLETADO.value,
                fecha_completado__month=ahora.month,
                fecha_completado__year=ahora.year,
            ).count(),
            "atrasados": Mantenimiento.objects.filter(
                estado=EstadoMantenimiento.PROGRAMADO.value,
                fecha_programada__lt=ahora,
            ).count(),
            "proximos_7_dias": Mantenimiento.objects.filter(
                estado=EstadoMantenimiento.PROGRAMADO.value,
                fecha_programada__gte=ahora,
                fecha_programada__lte=ahora + timedelta(days=7),
            ).count(),
        })

    # ─── Piezas, Imágenes, Notas ────────────────────────────

    @action(detail=True, methods=["get", "post"], url_path="piezas")
    def manejar_piezas(self, request, pk=None):
        mantenimiento = self.get_object()
        if request.method == "GET":
            piezas = mantenimiento.piezas.all()
            return Response(PiezaMantenimientoSerializer(piezas, many=True).data)

        serializer = PiezaMantenimientoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(mantenimiento=mantenimiento)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="imagenes",
            parser_classes=[parsers.MultiPartParser, parsers.FormParser])
    def subir_imagen(self, request, pk=None):
        mantenimiento = self.get_object()
        serializer = ImagenMantenimientoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(mantenimiento=mantenimiento)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get", "post"], url_path="notas")
    def manejar_notas(self, request, pk=None):
        mantenimiento = self.get_object()
        if request.method == "GET":
            notas = mantenimiento.notas.all()
            return Response(NotaMantenimientoSerializer(notas, many=True).data)

        serializer = NotaMantenimientoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(mantenimiento=mantenimiento, usuario=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get"], url_path="timeline")
    def timeline(self, request, pk=None):
        """Línea de tiempo completa del mantenimiento."""
        mantenimiento = self.get_object()
        notas = mantenimiento.notas.select_related("usuario").all()
        return Response({
            "mantenimiento": MantenimientoDetailSerializer(mantenimiento).data,
            "eventos": NotaMantenimientoSerializer(notas, many=True).data,
        })


class MantenimientoProgramadoViewSet(viewsets.ModelViewSet):
    queryset = MantenimientoProgramado.objects.select_related(
        "maquina", "asignado_a",
    ).all()
    serializer_class = MantenimientoProgramadoSerializer
    permission_classes = (IsAdminOrReadOnly,)
    filterset_fields = ["activo", "frecuencia", "tipo", "maquina"]

    @action(detail=True, methods=["post"])
    def generar_instancia(self, request, pk=None):
        """Genera una instancia de mantenimiento desde el programa."""
        programa = self.get_object()
        manto = Mantenimiento.objects.create(
            maquina=programa.maquina,
            tipo=programa.tipo,
            titulo=programa.titulo,
            descripcion=programa.descripcion,
            fecha_programada=timezone.now() + timezone.timedelta(days=1),
            asignado_a=programa.asignado_a,
            duracion_estimada=programa.duracion_estimada,
            programa_origen=programa,
        )
        programa.ultima_generacion = timezone.now()
        programa.save(update_fields=["ultima_generacion"])
        return Response(MantenimientoDetailSerializer(manto).data, status=status.HTTP_201_CREATED)
