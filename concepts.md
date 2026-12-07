# Major Concepts — EX280

Organized by the EX280 exam domains (OpenShift 4.x). Each `###` is one concept to understand well enough to explain and apply without notes.

## Cluster Fundamentals

### Projects vs. namespaces
- A **project** is a Kubernetes namespace plus OpenShift metadata (display name, description, requester).
- Users create projects with `oc new-project` via a **ProjectRequest**; admins can control who may do this (`self-provisioner` role) and what each new project contains (project template).

### The control plane and operators
- OpenShift 4 is **operator-managed**: almost every cluster component (ingress, authentication, DNS, console, registry) is run by a **ClusterOperator**.
- `oc get clusteroperators` (`co`) shows health: `AVAILABLE`, `PROGRESSING`, `DEGRADED`. A degraded operator is often where troubleshooting starts.
- `ClusterVersion` tracks the cluster's version and updates.

### Nodes, MachineConfig, and RHCOS
- Control plane and worker nodes run **Red Hat Enterprise Linux CoreOS** (immutable; configured through `MachineConfig`, not by hand).
- Get onto a node with `oc debug node/<name>` then `chroot /host` — no SSH needed.

### Troubleshooting flow
1. `oc get pods` → status (`CrashLoopBackOff`, `ImagePullBackOff`, `Pending`, `CreateContainerConfigError`).
2. `oc describe pod` → **Events** at the bottom (scheduling, image pulls, probes, quota).
3. `oc logs` (add `--previous` for crashed containers).
4. `oc get events --sort-by=.metadata.creationTimestamp` for the whole namespace.
5. `oc debug` to start a copy of a broken pod with a shell.

## Deploying Applications

### Deployments, ReplicaSets, pods
- A **Deployment** declares the desired pod template and replica count; it manages **ReplicaSets**, which manage pods.
- `DeploymentConfig` is deprecated (4.14+) — use Deployments.

### Services and routes
- A **Service** gives a stable virtual IP / DNS name (`svc.ns.svc.cluster.local`) to a set of pods selected by labels.
- A **Route** exposes a service outside the cluster through the **ingress controller** (HAProxy router) using a hostname under the cluster's apps domain.
- Kubernetes `Ingress` objects also work; OpenShift turns them into routes.

### `oc new-app`, templates, Helm, Kustomize
- `oc new-app` builds Deployment + Service (+ ImageStream) from an image, source repo, or template.
- **Templates** are parameterized lists of objects: `oc process` fills parameters, then `oc apply` creates them. Shared templates live in the `openshift` namespace.
- **Helm** charts: packaged, versioned apps with values files; `helm install/upgrade/rollback`.
- **Kustomize**: base + overlays patched without templating; `oc apply -k <dir>`.

### Labels and selectors
- Everything is tied together by labels: services select pods, network policies select pods/namespaces, quotas can select projects. `-l app=web` works on most `oc get/delete` commands.

## Managing Storage

### PersistentVolumes and PersistentVolumeClaims
- A **PVC** requests storage (size, access mode, optional storage class). A **PV** is the actual volume.
- With **dynamic provisioning** the storage class creates the PV automatically when a PVC is made.
- Access modes: `ReadWriteOnce` (RWO, one node), `ReadWriteMany` (RWX, many nodes), `ReadOnlyMany` (ROX), `ReadWriteOncePod`.
- Reclaim policy: `Delete` (default for dynamic) or `Retain`.

### Storage classes
- Define the provisioner and parameters. One can be marked default with the `storageclass.kubernetes.io/is-default-class: "true"` annotation.
- A PVC with no `storageClassName` gets the default class.

### ConfigMaps and Secrets as volumes or env
- Inject configuration as env vars (`oc set env --from=`) or as files (`oc set volumes --type=configmap|secret`).
- Secrets are base64-encoded, not encrypted by default; access is controlled by RBAC.

### StatefulSets
- Pods with stable identities and one PVC per replica via `volumeClaimTemplates` — used for databases.

## Application Reliability

### Health probes
- **Readiness**: is the pod ready for traffic? Failing removes it from service endpoints (no restart).
- **Liveness**: is the container alive? Failing restarts the container.
- **Startup**: holds off liveness/readiness until slow apps have started.
- Probe types: HTTP GET, TCP socket, exec command (and gRPC).

### Resource requests and limits
- **Requests**: what the scheduler reserves; decides which node a pod fits on.
- **Limits**: hard cap. Exceeding memory → OOMKilled; exceeding CPU → throttled.
- Quality of Service classes: Guaranteed (requests = limits), Burstable, BestEffort.

### Horizontal Pod Autoscaler
- Scales replicas on CPU/memory use **as a percentage of requests** — so the deployment must have requests set.
- Needs the metrics pipeline working (`oc adm top pods`).

### Replicas and pod disruption
- Multiple replicas + readiness probes = zero-downtime rollouts. `PodDisruptionBudget` limits voluntary evictions (e.g. node drains).

## Application Updates

### Image streams
- An **ImageStream** is an OpenShift pointer to images; **ImageStreamTags** (`name:tag`) track a specific image digest.
- Changing what a tag points to can **trigger** a rollout of deployments that use it.
- `--scheduled` imports re-check the source registry periodically.
- `oc set image-lookup` lets plain Deployments use an image stream name as the image.

### Deployment strategies
- **RollingUpdate** (default): replaces pods gradually; tuned with `maxSurge` / `maxUnavailable`.
- **Recreate**: stops all old pods before starting new — needed for RWO volumes shared by replicas.

### Rollouts and rollback
- Each pod template change makes a new revision. `oc rollout history`, `oc rollout undo`, `oc rollout pause/resume`.

## Authentication and Authorization

### OAuth and identity providers
- The cluster `OAuth` resource (`oauth/cluster`) lists **identity providers** (HTPasswd, LDAP, OIDC, …).
- **HTPasswd**: a secret in `openshift-config` holds an htpasswd file; the OAuth CR references it. Changing the secret makes the authentication operator roll new `oauth-openshift` pods.
- Objects: **User**, **Identity** (user ↔ provider link), **Group**. Deleting a user fully means deleting both user and identity.

### kubeadmin
- Temporary bootstrap admin. After granting `cluster-admin` to a real user, remove it: `oc delete secret kubeadmin -n kube-system`.

### RBAC
- **Role** / **RoleBinding**: namespaced. **ClusterRole** / **ClusterRoleBinding**: cluster-wide.
- A ClusterRole bound with a RoleBinding grants its permissions in one namespace only.
- Built-in roles to know: `cluster-admin`, `admin`, `edit`, `view`, `basic-user`, `self-provisioner`.
- Test with `oc auth can-i ... --as=<user>`.

### Groups
- Grant roles to groups instead of individuals. Virtual groups: `system:authenticated`, `system:authenticated:oauth`, `system:unauthenticated`.

## Network Security

### Route TLS termination
- **Edge**: TLS ends at the router; router → pod is plain HTTP.
- **Passthrough**: router passes encrypted traffic to the pod; pod presents the certificate.
- **Re-encrypt**: TLS to the router, then a new TLS connection from router to pod.
- `insecureEdgeTerminationPolicy`: `Redirect`, `Allow`, or `None`.

### Service serving certificates
- Annotating a service with `service.beta.openshift.io/serving-cert-secret-name=<name>` makes the service CA create a TLS secret for `svc.ns.svc`. Inject the CA bundle into a ConfigMap with `service.beta.openshift.io/inject-cabundle=true`.

### NetworkPolicy
- Without policies, all pods can talk to all pods. Once a pod is selected by any policy, only explicitly allowed traffic gets through (for that direction).
- `podSelector` / `namespaceSelector` in the **same** `from` entry = AND; in **separate** entries = OR.
- Allow the router: namespace label `policy-group.network.openshift.io/ingress: ""`.
- Namespaces have the label `kubernetes.io/metadata.name=<ns>` automatically.

## Exposing Non-HTTP Services

### Service types
- **ClusterIP**: internal only (default).
- **NodePort**: port 30000–32767 opened on every node.
- **LoadBalancer**: external IP from a cloud provider or **MetalLB** on bare metal.
- Routes only handle HTTP(S) and TLS with SNI — for raw TCP/UDP (databases, etc.) use LoadBalancer or NodePort.

### MetalLB
- Operator-installed. Define an `IPAddressPool` and an `L2Advertisement` (or BGP); LoadBalancer services then get IPs from the pool.

### Multus / secondary networks
- `NetworkAttachmentDefinition` attaches extra interfaces to pods (annotation `k8s.v1.cni.cncf.io/networks`).

## Developer Self-Service

### ResourceQuota and ClusterResourceQuota
- **ResourceQuota** caps total resources/object counts in one namespace. When CPU/memory quotas exist, every pod must set requests/limits (or get them from a LimitRange).
- **ClusterResourceQuota** spans many projects, selected by label or annotation.

### LimitRange
- Per-pod/container min, max, and **default** requests/limits in a namespace.

### Project templates
- `oc adm create-bootstrap-project-template` → edit (add quota, limitrange, network policies) → create in `openshift-config` → set `spec.projectRequestTemplate.name` in `projects.config.openshift.io/cluster`.

### Controlling self-provisioning
- The `self-provisioner` ClusterRole is bound to `system:authenticated:oauth`. Remove it to stop users creating projects; set the binding annotation `rbac.authorization.kubernetes.io/autoupdate: "false"` so it isn't restored.

## Operators

### Operator Lifecycle Manager (OLM)
- **CatalogSource**: catalog of operators (in `openshift-marketplace`).
- **PackageManifest**: what's available in catalogs (channels, versions).
- **OperatorGroup**: which namespaces an operator watches (one per namespace).
- **Subscription**: install this package from this channel; `installPlanApproval: Automatic | Manual`.
- **InstallPlan**: the resources to create; must be approved if Manual.
- **ClusterServiceVersion (CSV)**: the installed operator version; its phase should be `Succeeded`.

## Application Security

### Security Context Constraints (SCC)
- Control what pods may do: run as any UID, use host network/paths, privileges. Default for most pods is `restricted-v2` (random UID, no root).
- Images that need root or a fixed UID fail under restricted-v2 → give their **service account** a broader SCC like `anyuid`.
- `oc adm policy scc-subject-review` tells you which SCC a workload needs.

### Service accounts
- Pod identity for API access and SCC. Assign with `oc set serviceaccount`. Grant API access with roles bound to `system:serviceaccount:<ns>:<sa>`.

### Jobs and CronJobs
- **Job**: runs pods to completion. **CronJob**: Job on a cron schedule. Often combined with a service account that has specific RBAC for cluster-maintenance tasks.
