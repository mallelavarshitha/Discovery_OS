from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from projects.permissions import IsOwnerOrAdmin
from .models import ExperimentDesign
from .serializers import ExperimentDesignSerializer
from .services import refine_experiment_design


class ExperimentDesignViewSet(viewsets.ModelViewSet):
    """
    API endpoint for listing, editing (PATCH/PUT), deleting, and AI-refining experimental protocols.
    """
    serializer_class = ExperimentDesignSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        user = self.request.user
        project_id = self.request.query_params.get('project') or self.request.query_params.get('project_id')
        if user.is_staff or user.is_superuser:
            qs = ExperimentDesign.objects.all()
        else:
            qs = ExperimentDesign.objects.filter(project__owner=user)
        if project_id:
            qs = qs.filter(project_id=project_id)
        return qs

    @action(detail=True, methods=['post'], url_path='refine')
    def refine(self, request, pk=None):
        """
        Human-in-the-Loop AI-assisted refinement of this specific experimental protocol.
        Accepts: { "instruction": "Add 2-week baseline comparison against Kriging..." }
        """
        experiment = self.get_object()
        instruction = request.data.get('instruction', '').strip()
        if not instruction:
            return Response(
                {"error": "instruction field is required for AI refinement."},
                status=status.HTTP_400_BAD_REQUEST
            )

        res = refine_experiment_design(str(experiment.id), instruction)
        if not res:
            return Response(
                {"error": "Failed to refine experiment design."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        experiment.refresh_from_db()
        serializer = self.get_serializer(experiment)
        return Response({
            "message": "Experimental protocol successfully refined.",
            "experiment": serializer.data,
            "fidelity": res.get("grounding_fidelity_score", 9.5),
        }, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='simulate')
    def simulate(self, request, pk=None):
        """
        Run in-silico Monte Carlo experiment simulation & synthetic data generation.
        Accepts optional parameters:
        {
            "sample_size": 120,
            "noise_level": 0.15,
            "metric_index": 0,
            "effect_multiplier": 1.0,
            "seed": 42
        }
        """
        experiment = self.get_object()
        try:
            sample_size = int(request.data.get('sample_size', 120))
        except (ValueError, TypeError):
            sample_size = 120
        try:
            noise_level = float(request.data.get('noise_level', 0.15))
        except (ValueError, TypeError):
            noise_level = 0.15
        try:
            metric_index = int(request.data.get('metric_index', 0))
        except (ValueError, TypeError):
            metric_index = 0
        try:
            effect_multiplier = float(request.data.get('effect_multiplier', 1.0))
        except (ValueError, TypeError):
            effect_multiplier = 1.0
        seed = request.data.get('seed')
        if seed is not None:
            try:
                seed = int(seed)
            except (ValueError, TypeError):
                seed = None

        from .simulation import generate_experiment_simulation
        sim_data = generate_experiment_simulation(
            experiment=experiment,
            sample_size=sample_size,
            noise_level=noise_level,
            metric_index=metric_index,
            effect_multiplier=effect_multiplier,
            seed=seed
        )

        # Cache the simulation summary in metadata for persistence
        if not isinstance(experiment.metadata, dict):
            experiment.metadata = {}
        experiment.metadata['latest_simulation'] = {
            "metric_name": sim_data["metric_name"],
            "unit": sim_data["unit"],
            "sample_size": sim_data["sample_size"],
            "control_mean": sim_data["control_mean"],
            "treatment_mean": sim_data["treatment_mean"],
            "cohens_d": sim_data["cohens_d"],
            "p_value_formatted": sim_data["p_value_formatted"],
            "statistical_power": sim_data["statistical_power"],
            "recommended_sample_size": sim_data["recommended_sample_size"],
        }
        experiment.save(update_fields=['metadata', 'updated_at'])

        return Response(sim_data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'], url_path='download-csv')
    def download_csv(self, request, pk=None):
        """
        Download the latest synthetic data CSV for this experiment.
        """
        from django.http import HttpResponse
        experiment = self.get_object()
        from .simulation import generate_experiment_simulation
        sim_data = generate_experiment_simulation(experiment=experiment, sample_size=150)
        
        response = HttpResponse(sim_data['csv_data'], content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="synthetic_data_{experiment.id}.csv"'
        return response

    @action(detail=True, methods=['get'], url_path='download-script')
    def download_script(self, request, pk=None):
        """
        Download the reproducible Python analysis script for this experiment.
        """
        from django.http import HttpResponse
        experiment = self.get_object()
        from .simulation import generate_experiment_simulation
        sim_data = generate_experiment_simulation(experiment=experiment, sample_size=150)
        
        response = HttpResponse(sim_data['python_script'], content_type='text/x-python; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="analyze_experiment_{experiment.id}.py"'
        return response
