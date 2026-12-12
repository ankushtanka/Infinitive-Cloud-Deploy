{{- define "infinitive-nexus.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- define "infinitive-nexus.fullname" -}}
{{- if .Values.fullnameOverride -}}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- printf "%s-%s" .Release.Name (include "infinitive-nexus.name" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- end -}}
{{- define "infinitive-nexus.labels" -}}
app.kubernetes.io/name: {{ include "infinitive-nexus.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version | replace "+" "_" }}
{{- end -}}
{{- define "infinitive-nexus.selectorLabels" -}}
app.kubernetes.io/name: {{ include "infinitive-nexus.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}
