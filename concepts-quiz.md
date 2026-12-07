# Concepts Quiz — EX280

Questions on the ideas in [concepts.md](concepts.md). The site grades them in your browser and saves your answers and score in `localStorage`, so you can stop and come back later.

Format: `##` = exam domain, `###` = one question. Options are `- [ ]` (wrong) and `- [x]` (right). More than one `[x]` means "select all that apply". Text after the options is the explanation shown after you check.

Every question starts with an `Added: <ISO 8601 date-time>` line (e.g. `Added: 2026-12-06T19:54:51-06:00`) so new questions are easy to spot. The quiz can show the newest first or only recent ones, and **Export JSON** downloads your answers and answer history.

## Cluster Fundamentals

### What is an OpenShift project?
Added: 2026-12-06T19:54:51-06:00
- [ ] A Git repository that OpenShift builds from
- [x] A Kubernetes namespace plus OpenShift metadata such as display name and requester
- [ ] A group of nodes reserved for one team
- [ ] A Helm release

A project is a namespace with extra annotations. Users create one with `oc new-project`, which makes a **ProjectRequest**.

### `oc get clusteroperators` shows one operator with `DEGRADED=True`. What does that tell you?
Added: 2026-12-06T19:54:51-06:00
- [ ] The cluster is upgrading and nothing is wrong
- [ ] The operator has been removed
- [x] That cluster component is unhealthy, so it is a good place to start troubleshooting
- [ ] The operator is waiting for an InstallPlan to be approved

`AVAILABLE`, `PROGRESSING` and `DEGRADED` describe each ClusterOperator. Degraded means it is not working as it should.

### How do you change the configuration of a RHCOS node?
Added: 2026-12-06T19:54:51-06:00
- [ ] SSH in and edit files under `/etc`
- [x] With a `MachineConfig` object
- [ ] With `oc edit node`
- [ ] With a ConfigMap in `openshift-config`

RHCOS is immutable and managed by the Machine Config Operator. For one-off inspection use `oc debug node/<name>` and `chroot /host`.

### A pod is `CrashLoopBackOff`. Which command shows output from the container that just crashed?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc describe pod <pod>`
- [ ] `oc logs <pod>`
- [x] `oc logs <pod> --previous`
- [ ] `oc get events`

`--previous` shows logs from the last terminated container. The current one may have just restarted and have no output yet.

## Deploying Applications

### In OpenShift 4.14 and later, what should you use in place of DeploymentConfig?
Added: 2026-12-06T19:54:51-06:00
- [x] Deployment
- [ ] ReplicationController
- [ ] StatefulSet
- [ ] BuildConfig

DeploymentConfig is deprecated. A Deployment manages ReplicaSets, which manage pods.

### What exposes a Service outside the cluster with a hostname under the apps domain?
Added: 2026-12-06T19:54:51-06:00
- [ ] A NodePort
- [ ] A NetworkPolicy
- [x] A Route
- [ ] An ImageStream

Routes are served by the ingress controller (HAProxy router).

### Where do the shared templates that every user can see live?
Added: 2026-12-06T19:54:51-06:00
- [ ] `openshift-config`
- [x] `openshift`
- [ ] `kube-system`
- [ ] `openshift-marketplace`

Templates in the `openshift` namespace are visible to everyone. `oc process` fills in parameters and `oc apply` creates the objects.

### How do you apply a Kustomize overlay?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc process -k <dir>`
- [ ] `helm install -k <dir>`
- [x] `oc apply -k <dir>`
- [ ] `oc new-app --kustomize <dir>`

`-k` tells `oc apply` to build the kustomization in that directory first.

## Managing Storage

### Which access mode lets pods on many nodes mount the volume read-write?
Added: 2026-12-06T19:54:51-06:00
- [ ] ReadWriteOnce
- [ ] ReadOnlyMany
- [x] ReadWriteMany
- [ ] ReadWriteOncePod

RWX = many nodes, read-write. RWO = one node. ROX = many nodes, read-only. RWOP = one pod.

### A PVC is created without a `storageClassName`. What happens?
Added: 2026-12-06T19:54:51-06:00
- [ ] It stays Pending forever
- [x] It uses the storage class marked as default
- [ ] It uses the first storage class in alphabetical order
- [ ] It becomes an `emptyDir`

The default class has the annotation `storageclass.kubernetes.io/is-default-class: "true"`.

### Which statements about Secrets are true? (select all)
Added: 2026-12-06T19:54:51-06:00
- [x] Their values are base64-encoded, not encrypted, by default
- [x] They can be mounted as files or injected as environment variables
- [ ] Anyone who can see the namespace can read them
- [x] Access to them is controlled with RBAC

Use `oc set env --from=secret/<name>` or `oc set volumes --type=secret`.

### What does a StatefulSet give each replica that a Deployment does not?
Added: 2026-12-06T19:54:51-06:00
- [ ] A higher QoS class
- [x] A stable identity and its own PVC from `volumeClaimTemplates`
- [ ] A dedicated node
- [ ] Automatic backups

That is why databases usually run as StatefulSets.

## Application Reliability

### A readiness probe starts failing. What happens?
Added: 2026-12-06T19:54:51-06:00
- [ ] The container is restarted
- [x] The pod is removed from the service endpoints, but not restarted
- [ ] The pod is deleted and rescheduled
- [ ] The deployment rolls back

Liveness failures restart the container. Readiness failures only stop traffic.

### Which probe holds off the others while a slow application starts?
Added: 2026-12-06T19:54:51-06:00
- [ ] Liveness
- [ ] Readiness
- [x] Startup
- [ ] gRPC

The startup probe runs first. Liveness and readiness begin only after it succeeds.

### A container uses more memory than its limit. What happens?
Added: 2026-12-06T19:54:51-06:00
- [ ] It is throttled
- [ ] Nothing, limits are advisory
- [x] It is OOMKilled
- [ ] The pod is moved to another node

Over the CPU limit the container is throttled. Over the memory limit it is killed.

### Why does a HorizontalPodAutoscaler need resource requests set on the deployment?
Added: 2026-12-06T19:54:51-06:00
- [ ] HPAs only work with Guaranteed QoS pods
- [x] It measures CPU/memory use as a percentage of the requests
- [ ] Requests tell the HPA the maximum replicas
- [ ] It doesn't; requests are optional

Without requests there is nothing to compute a percentage against, and the HPA shows `<unknown>`.

### A pod's requests equal its limits for every container. What is its QoS class?
Added: 2026-12-06T19:54:51-06:00
- [x] Guaranteed
- [ ] Burstable
- [ ] BestEffort
- [ ] Restricted

Requests below limits = Burstable. No requests or limits = BestEffort.

## Application Updates

### What can happen when an ImageStreamTag is moved to a new image?
Added: 2026-12-06T19:54:51-06:00
- [ ] Nothing until someone runs `oc rollout restart`
- [x] Deployments with an image change trigger on that tag roll out the new image
- [ ] The old image is deleted from the registry
- [ ] The build config is deleted

Add a trigger with `oc set triggers deployment/<name> --from-image=<is>:<tag> --containers=<c>`.

### Several replicas share a ReadWriteOnce volume. Which deployment strategy avoids two pods fighting over it during a rollout?
Added: 2026-12-06T19:54:51-06:00
- [ ] RollingUpdate
- [x] Recreate
- [ ] Blue-green
- [ ] Canary

Recreate stops every old pod before starting new ones.

### Which command returns a deployment to its previous revision?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc rollout restart`
- [ ] `oc rollout pause`
- [x] `oc rollout undo`
- [ ] `oc rollback latest`

Add `--to-revision=N` to pick a specific revision from `oc rollout history`.

## Authentication and Authorization

### Where does the HTPasswd identity provider read its users from?
Added: 2026-12-06T19:54:51-06:00
- [ ] A ConfigMap in `openshift-authentication`
- [x] A secret in `openshift-config`, referenced by the `oauth/cluster` resource
- [ ] `/etc/htpasswd` on each control plane node
- [ ] A User object per person

Changing the secret makes the authentication operator roll out new `oauth-openshift` pods.

### To remove a user completely, which objects do you delete? (select all)
Added: 2026-12-06T19:54:51-06:00
- [x] The User
- [x] The Identity
- [ ] The OAuth resource
- [ ] The ClusterOperator

Also remove the user from the htpasswd file, or they are recreated at their next login.

### What must you do before deleting the `kubeadmin` secret?
Added: 2026-12-06T19:54:51-06:00
- [ ] Nothing, it can always be recreated
- [x] Give `cluster-admin` to another user and check you can log in as them
- [ ] Restart the API server
- [ ] Remove all identity providers

Without another cluster admin you would lock yourself out.

### A ClusterRole is bound with a RoleBinding in namespace `myproj`. Where does it apply?
Added: 2026-12-06T19:54:51-06:00
- [ ] Across the whole cluster
- [x] Only in `myproj`
- [ ] Nowhere; ClusterRoles need ClusterRoleBindings
- [ ] In every namespace with the same labels

This is how built-in roles like `edit` and `view` are granted per project.

### Which command checks whether `user1` can create deployments in `myproj`?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc policy who-can user1 create deployments`
- [x] `oc auth can-i create deployments --as=user1 -n myproj`
- [ ] `oc get rolebindings --user=user1`
- [ ] `oc whoami --as=user1`

## Network Security

### Which route type sends TLS all the way to the pod, without the router decrypting it?
Added: 2026-12-06T19:54:51-06:00
- [ ] Edge
- [x] Passthrough
- [ ] Re-encrypt
- [ ] Insecure

Edge ends TLS at the router. Re-encrypt ends it at the router and opens a new TLS connection to the pod.

### Which annotation makes the service CA create a TLS certificate for a service?
Added: 2026-12-06T19:54:51-06:00
- [x] `service.beta.openshift.io/serving-cert-secret-name`
- [ ] `service.beta.openshift.io/inject-cabundle`
- [ ] `route.openshift.io/termination`
- [ ] `cert-manager.io/issuer`

`inject-cabundle=true` is for ConfigMaps that should receive the CA bundle.

### A namespace has no NetworkPolicies. What traffic is allowed between pods?
Added: 2026-12-06T19:54:51-06:00
- [x] All of it
- [ ] None of it
- [ ] Only traffic within the namespace
- [ ] Only traffic from the router

Once any policy selects a pod, only traffic that a policy allows can reach it (for that direction).

### In one `from` entry you put both a `namespaceSelector` and a `podSelector`. How are they combined?
Added: 2026-12-06T19:54:51-06:00
- [ ] OR: either match is allowed
- [x] AND: the pod must match both
- [ ] The podSelector is ignored
- [ ] It is a validation error

Put them in separate `- ` list entries to get OR.

### Which namespace label lets you allow traffic from the router in a NetworkPolicy?
Added: 2026-12-06T19:54:51-06:00
- [ ] `kubernetes.io/metadata.name: openshift-ingress`
- [x] `policy-group.network.openshift.io/ingress: ""`
- [ ] `network.openshift.io/policy-group: router`
- [ ] `app: router`

## Exposing Non-HTTP Services

### You need to expose a PostgreSQL database (raw TCP) outside the cluster. What works? (select all)
Added: 2026-12-06T19:54:51-06:00
- [ ] An edge route
- [x] A LoadBalancer service
- [x] A NodePort service
- [ ] A ClusterIP service

Routes handle HTTP(S) and TLS with SNI only.

### On bare metal, what gives LoadBalancer services an external IP?
Added: 2026-12-06T19:54:51-06:00
- [ ] The ingress controller
- [x] MetalLB, with an `IPAddressPool` and an `L2Advertisement` (or BGP)
- [ ] Multus
- [ ] The service CA

### What range do NodePort services use by default?
Added: 2026-12-06T19:54:51-06:00
- [ ] 1024–2048
- [ ] 8000–9000
- [x] 30000–32767
- [ ] 49152–65535

### What attaches an extra network interface to a pod?
Added: 2026-12-06T19:54:51-06:00
- [ ] A second Service
- [x] A `NetworkAttachmentDefinition` plus the `k8s.v1.cni.cncf.io/networks` annotation
- [ ] An `IPAddressPool`
- [ ] A Route with `--port`

## Developer Self-Service

### A ResourceQuota caps CPU and memory in a namespace. A pod has no requests or limits and there is no LimitRange. What happens?
Added: 2026-12-06T19:54:51-06:00
- [ ] The pod gets the quota's defaults
- [x] The pod is rejected
- [ ] The pod runs as BestEffort
- [ ] The quota is ignored for that pod

With compute quotas, every pod must set requests/limits, or get defaults from a LimitRange.

### What sets default requests and limits for containers in a namespace?
Added: 2026-12-06T19:54:51-06:00
- [ ] ResourceQuota
- [x] LimitRange
- [ ] ClusterResourceQuota
- [ ] The project template

### Which resource caps resources across many projects selected by label?
Added: 2026-12-06T19:54:51-06:00
- [ ] ResourceQuota
- [ ] LimitRange
- [x] ClusterResourceQuota
- [ ] PodDisruptionBudget

### Where is the custom project template referenced?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oauth/cluster`
- [x] `spec.projectRequestTemplate.name` in `projects.config.openshift.io/cluster`
- [ ] A ConfigMap in `openshift`
- [ ] The `self-provisioners` ClusterRoleBinding

The template itself is created in `openshift-config`.

### After removing `self-provisioner` from `system:authenticated:oauth`, why set `rbac.authorization.kubernetes.io/autoupdate: "false"` on the binding?
Added: 2026-12-06T19:54:51-06:00
- [ ] To make the change take effect immediately
- [x] So the cluster does not restore the default binding
- [ ] So that existing projects are deleted
- [ ] It is required before any RBAC edit

## Operators

### Which OLM object says "install this package from this channel"?
Added: 2026-12-06T19:54:51-06:00
- [ ] CatalogSource
- [ ] OperatorGroup
- [x] Subscription
- [ ] ClusterServiceVersion

### A Subscription uses `installPlanApproval: Manual`. What must you do to install the operator?
Added: 2026-12-06T19:54:51-06:00
- [ ] Delete the CatalogSource
- [x] Approve the InstallPlan
- [ ] Restart the operator pod
- [ ] Create a second OperatorGroup

Patch it with `{"spec":{"approved":true}}`.

### Which object's phase should be `Succeeded` once an operator is installed?
Added: 2026-12-06T19:54:51-06:00
- [ ] InstallPlan
- [ ] PackageManifest
- [x] ClusterServiceVersion
- [ ] OperatorGroup

### How many OperatorGroups can a namespace have?
Added: 2026-12-06T19:54:51-06:00
- [x] One
- [ ] One per operator
- [ ] As many as you like
- [ ] None; they are cluster-scoped

## Application Security

### Which SCC do most pods get by default?
Added: 2026-12-06T19:54:51-06:00
- [ ] `anyuid`
- [ ] `privileged`
- [x] `restricted-v2`
- [ ] `hostnetwork`

`restricted-v2` runs containers as a random non-root UID.

### An image must run as root. What is the usual fix?
Added: 2026-12-06T19:54:51-06:00
- [ ] Give the developer `cluster-admin`
- [x] Create a service account, add the `anyuid` SCC to it, and set it on the deployment
- [ ] Add `runAsUser: 0` to the pod and nothing else
- [ ] Edit the `restricted-v2` SCC

`oc adm policy scc-subject-review` tells you which SCC a workload needs.

### What is the full user name of service account `web-sa` in namespace `myproj`, as used in role bindings?
Added: 2026-12-06T19:54:51-06:00
- [ ] `myproj:web-sa`
- [ ] `serviceaccount/web-sa`
- [x] `system:serviceaccount:myproj:web-sa`
- [ ] `sa:myproj/web-sa`

### What is the difference between a Job and a CronJob?
Added: 2026-12-06T19:54:51-06:00
- [ ] A Job runs forever; a CronJob runs once
- [x] A Job runs pods to completion once; a CronJob creates Jobs on a schedule
- [ ] A CronJob can only run on control plane nodes
- [ ] There is none; CronJob is the old name
