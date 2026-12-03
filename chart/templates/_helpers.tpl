{{/* Chart-scoped resource name prefix, used only by the hook's own ConfigMap/Secret/Job (the 8 services' own resources are named literally, matching bytepunx/deploy). */}}
{{- define "authstar-chart.fullname" -}}
{{- .Release.Name | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "authstar-chart.labels" -}}
app.kubernetes.io/name: authstar
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{/*
Shared template snippets used by every service's Deployment. Kept small and
literal rather than one large parameterized "generic Deployment" macro, so
each templates/<service>/deployment.yaml stays a readable, side-by-side
mirror of that service's real manifest in bytepunx/deploy.
*/}}

{{/* Standard labels for a given service name (passed as the string "." ). */}}
{{- define "authstar.labels" -}}
app: {{ . }}
{{- end -}}

{{/*
A service's signet setting: its own .Values.<service>.signet.<key> when set,
else the global one (global.trustDomain, or global.signet.<key>); fails naming
the global key when both are empty.
Usage: {{ include "authstar.signet" (list $ "<service>" "<key>") }}, key one of
trustDomain, namespace, addr, adminAddr.
*/}}
{{- define "authstar.signet" -}}
{{- $root := index . 0 -}}
{{- $service := index . 1 -}}
{{- $key := index . 2 -}}
{{- $own := dig "signet" $key "" (index $root.Values $service | default dict) -}}
{{- $globalKey := ternary "global.trustDomain" (printf "global.signet.%s" $key) (eq $key "trustDomain") -}}
{{- $global := "" -}}
{{- if eq $key "trustDomain" -}}
{{- $global = dig "trustDomain" "" ($root.Values.global | default dict) -}}
{{- else -}}
{{- $global = dig "signet" $key "" ($root.Values.global | default dict) -}}
{{- end -}}
{{- required (printf "%s is required (or %s.signet.%s)" $globalKey $service $key) (default $global $own) -}}
{{- end -}}

{{/*
The hook's signet admin address: hook.signetAdminAddr when set, else
global.signet.adminAddr; fails naming the global key when both are empty.
*/}}
{{- define "authstar.hookSignetAdminAddr" -}}
{{- $global := dig "signet" "adminAddr" "" (.Values.global | default dict) -}}
{{- required "global.signet.adminAddr is required (or hook.signetAdminAddr)" (default $global .Values.hook.signetAdminAddr) -}}
{{- end -}}

{{/* imagePullSecrets block, chart-wide; none when imagePullSecretName is empty. */}}
{{- define "authstar.imagePullSecrets" -}}
{{- with .Values.imagePullSecretName -}}
imagePullSecrets:
  - name: {{ . }}
{{- end -}}
{{- end -}}

{{/*
A component's image, repository:tag: its own .Values.<name>.image.tag when
set, else .Values.imageTags.<name>, the release tag scripts/chart-package.sh
stamps; fails naming the component when both are empty.
Usage: {{ include "authstar.image" (list $ "<name>") }}, name a service or hook.
*/}}
{{- define "authstar.image" -}}
{{- $root := index . 0 -}}
{{- $name := index . 1 -}}
{{- $image := (index $root.Values $name).image -}}
{{- $default := dig $name "" ($root.Values.imageTags | default dict) -}}
{{- $tag := required (printf "%s.image.tag or imageTags.%s is required" $name $name) (default $default $image.tag) -}}
{{- printf "%s:%s" $image.repository $tag -}}
{{- end -}}

{{/*
TCP liveness/readiness probes, matching every live authstar-platform
Deployment (no service has a dedicated health route yet).
Usage: {{ include "authstar.probes" .Values.<service>.port }}
*/}}
{{- define "authstar.probes" -}}
livenessProbe:
  tcpSocket:
    port: {{ . }}
  initialDelaySeconds: 5
  periodSeconds: 10
  failureThreshold: 3
readinessProbe:
  tcpSocket:
    port: {{ . }}
  initialDelaySeconds: 5
  periodSeconds: 5
  failureThreshold: 3
{{- end -}}

{{/*
Resource requests/limits block.
Usage: {{ include "authstar.resources" .Values.<service>.resources }}
*/}}
{{- define "authstar.resources" -}}
resources:
{{ toYaml . | indent 2 }}
{{- end -}}

{{/*
extraEnv passthrough -- a raw list of {name, value} / {name, valueFrom}
entries merged verbatim, not specially templated (Story 001, Provisioning
hook section).
Usage: {{ include "authstar.extraEnv" .Values.<service>.extraEnv }}
(emits nothing if the list is empty, so it's always safe to append into an
existing `env:` list via nindent)
*/}}
{{- define "authstar.extraEnv" -}}
{{- if . }}
{{ toYaml . }}
{{- end -}}
{{- end -}}

{{/* SPIFFE CSI volume mount, for the services that dial signet directly. */}}
{{- define "authstar.spiffeVolumeMount" -}}
- name: spiffe
  mountPath: /run/spire/sockets
  readOnly: true
{{- end -}}

{{/* SPIFFE CSI volume, for the services that dial signet directly. */}}
{{- define "authstar.spiffeVolume" -}}
- name: spiffe
  csi:
    driver: csi.spiffe.io
    readOnly: true
{{- end -}}

{{/*
A service's pod-level extras, each empty by default: hostAliases and
podSecurityContext (rendered as the pod's securityContext), for a sidecar
such as the integration harness's TLS front. Prints nothing when both are
empty, so a template renders it inside `with`.
Usage: {{ with include "authstar.podExtras" (list $ "<service>") }}{{ . | nindent 6 }}{{ end }}
*/}}
{{- define "authstar.podExtras" -}}
{{- $svc := index (index . 0).Values (index . 1) -}}
{{- $out := dict -}}
{{- with $svc.hostAliases }}{{ $_ := set $out "hostAliases" . }}{{ end -}}
{{- with $svc.podSecurityContext }}{{ $_ := set $out "securityContext" . }}{{ end -}}
{{- if $out }}{{ toYaml $out }}{{ end -}}
{{- end -}}

{{/*
A service's extra containers, volumes, or volume mounts of its own container:
the raw list at .Values.<service>.<key> (extraContainers, extraVolumes, or
extraVolumeMounts), empty by default. Prints nothing for an empty list.
Usage: {{ with include "authstar.extraList" (list $ "<service>" "<key>") }}{{ . | nindent N }}{{ end }}
*/}}
{{- define "authstar.extraList" -}}
{{- $svc := index (index . 0).Values (index . 1) -}}
{{- with index $svc (index . 2) }}
{{- toYaml . }}
{{- end }}
{{- end -}}
