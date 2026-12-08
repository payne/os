# EX280 Practice Exam 2 — Applications and Networking

Practice exam 2 of 3 ([how they differ](#exams)). 15 hands-on tasks in **3 hours**, built around one team's project, `orbit`. Exam 2 focuses on application packaging, updates and networking: Helm, Kustomize, image streams, rollouts, service certificates and network policies. It also covers user maintenance, custom roles, cluster-wide quotas and operator install plans. The task statements give less help than Exam 1: they say what the end state must be, not which command to use.

Use a practice cluster where you are cluster-admin. Exam 2 does not depend on Exam 1: it works on a fresh cluster, or on one where you finished Exam 1 (its users and projects are left alone).

## Before you start

Log in as a cluster admin and set the variables the tasks use:

```bash
oc login -u kubeadmin https://api.<cluster-domain>:6443   # or as ada, if you did Exam 1
APPS=$(oc get ingresses.config cluster -o jsonpath='{.spec.domain}')
ADMIN_CTX=$(oc config current-context)
```

Run this setup once. It adds an HTPasswd identity provider `exam2-users` with the users `amy`, `bob` and `carl` (password `orbitpass`), and logs `carl` in once so his user and identity exist:

```bash
htpasswd -c -B -b /tmp/exam2.htpasswd amy orbitpass
htpasswd -B -b /tmp/exam2.htpasswd bob orbitpass
htpasswd -B -b /tmp/exam2.htpasswd carl orbitpass
oc create secret generic exam2-htpasswd -n openshift-config --from-file htpasswd=/tmp/exam2.htpasswd

IDP='{"name":"exam2-users","mappingMethod":"claim","type":"HTPasswd","htpasswd":{"fileData":{"name":"exam2-htpasswd"}}}'
oc patch oauth cluster --type json -p "[{\"op\":\"add\",\"path\":\"/spec/identityProviders/-\",\"value\":$IDP}]" \
  || oc patch oauth cluster --type merge -p "{\"spec\":{\"identityProviders\":[$IDP]}}"

sleep 30; oc wait co/authentication --for condition=Progressing=False --timeout 10m
oc login -u carl -p orbitpass && oc config use-context "$ADMIN_CTX"
oc new-project orbit
```

You also need the `helm` CLI (`helm version`). The web console's **?** → Command line tools page links to it.

## Task 1: Maintain HTPasswd users

Domain: Authentication and authorization

In the `exam2-users` provider:

- Add the user `dana` with password `orbitpass`.
- Change `bob`'s password to `n3wpass`.
- Remove `carl` completely: he can't log in, and no `User` or `Identity` object is left for him.
- Don't change the other users' passwords.

### Solution

```bash
oc extract secret/exam2-htpasswd -n openshift-config --to /tmp/exam2 --confirm
htpasswd -B -b /tmp/exam2/htpasswd dana orbitpass
htpasswd -B -b /tmp/exam2/htpasswd bob n3wpass
htpasswd -D /tmp/exam2/htpasswd carl
oc set data secret/exam2-htpasswd -n openshift-config --from-file htpasswd=/tmp/exam2/htpasswd

oc delete user carl
oc delete identity exam2-users:carl
```

Changing the secret rolls out new `oauth-openshift` pods; wait a minute before testing.

### Verify

```bash
oc get users; oc get identities | grep exam2-users     # no carl
oc login -u bob -p n3wpass && oc whoami
oc login -u dana -p orbitpass && oc whoami
oc login -u carl -p orbitpass                          # Login failed
oc config use-context "$ADMIN_CTX"
```

## Task 2: Groups and a custom role

Domain: Authentication and authorization

- Group `orbit-devs` (`amy`, `dana`) can create and change resources in `orbit`.
- Group `auditors` (`bob`) can read secrets in `orbit` — only `get` and `list` on secrets, nothing else in that project — through a role named `secret-reader`.
- `bob` can also read (not change) everything in the whole cluster.

### Solution

```bash
oc adm groups new orbit-devs amy dana
oc adm groups new auditors bob
oc policy add-role-to-group edit orbit-devs -n orbit

oc create role secret-reader --verb get,list --resource secrets -n orbit
oc create rolebinding auditors-secret-reader --role secret-reader --group auditors -n orbit

oc adm policy add-cluster-role-to-user cluster-reader bob
```

### Verify

```bash
oc auth can-i list secrets -n orbit --as bob --as-group auditors       # yes
oc auth can-i delete secrets -n orbit --as bob --as-group auditors     # no
oc auth can-i list nodes --as bob                                      # yes (cluster-reader)
oc auth can-i create deployments -n orbit --as dana --as-group orbit-devs   # yes
```

## Task 3: Package an app with Helm

Domain: Deploying applications

- Create a Helm chart `orbit-chart` (in `~/orbit-chart`) whose app runs `quay.io/redhattraining/hello-world-nginx:v1.0` and listens on port 8080.
- Install it into `orbit` as release `orbit-web` with 2 replicas.
- Upgrade the release to 3 replicas, then roll back to the first revision. The release history must show all three revisions.

### Solution

```bash
cd ~ && helm create orbit-chart
```

In `orbit-chart/values.yaml` set:

```yaml
replicaCount: 2
image:
  repository: quay.io/redhattraining/hello-world-nginx
  tag: "v1.0"
service:
  port: 8080
```

The generated `deployment.yaml` uses `.Values.service.port` as the container port, so the probes hit 8080.

```bash
helm install orbit-web ./orbit-chart -n orbit
helm upgrade orbit-web ./orbit-chart -n orbit --set replicaCount=3
helm rollback orbit-web 1 -n orbit
```

### Verify

```bash
helm list -n orbit
helm history orbit-web -n orbit         # 1 install, 2 upgrade, 3 rollback to 1
oc get deployment orbit-web-orbit-chart -n orbit    # READY 2/2
```

## Task 4: Deploy with Kustomize

Domain: Deploying applications

- In `~/orbit-kustomize`, create a `base` with a deployment `api` (image `quay.io/redhattraining/hello-world-nginx:v1.0`, 1 replica) and a service `api` on port 8080.
- Create an overlay `overlays/prod` that sets 3 replicas, adds the label `env: prod` to every resource, and uses image tag `v1.0`.
- Apply the `prod` overlay to `orbit`.

### Solution

```bash
mkdir -p ~/orbit-kustomize/base ~/orbit-kustomize/overlays/prod && cd ~/orbit-kustomize
oc create deployment api --image quay.io/redhattraining/hello-world-nginx:v1.0 --dry-run=client -o yaml > base/deployment.yaml
oc create service clusterip api --tcp 8080:8080 --dry-run=client -o yaml > base/service.yaml
```

`base/kustomization.yaml`:

```yaml
resources:
- deployment.yaml
- service.yaml
```

`overlays/prod/kustomization.yaml`:

```yaml
resources:
- ../../base
labels:
- pairs:
    env: prod
replicas:
- name: api
  count: 3
images:
- name: quay.io/redhattraining/hello-world-nginx
  newTag: v1.0
```

```bash
oc kustomize overlays/prod          # preview
oc apply -k overlays/prod -n orbit
```

### Verify

```bash
oc get deployment,svc -n orbit -l env=prod     # api, READY 3/3
oc get endpoints api -n orbit
```

## Task 5: Image streams and triggers

Domain: Application updates

- Create an image stream `hello` in `orbit` with tag `v1.0` imported from `quay.io/redhattraining/hello-world-nginx:v1.0`, checked for updates on a schedule.
- Add the tag `hello:stable` pointing at `hello:v1.0`.
- Create a deployment `greeter` that runs `hello:stable` and redeploys automatically whenever `hello:stable` changes.

### Solution

```bash
oc import-image hello:v1.0 -n orbit --from quay.io/redhattraining/hello-world-nginx:v1.0 --confirm --scheduled
oc tag hello:v1.0 hello:stable -n orbit

oc create deployment greeter -n orbit --image quay.io/redhattraining/hello-world-nginx:v1.0
oc set triggers deployment/greeter -n orbit --from-image hello:stable -c hello-world-nginx
```

The trigger rewrites the container image to the stream tag's current digest and redeploys when the tag moves.

### Verify

```bash
oc get istag -n orbit                        # hello:v1.0, hello:stable
oc describe is hello -n orbit | grep -i scheduled
oc set triggers deployment/greeter -n orbit  # image trigger on hello:stable (auto)
oc get deployment greeter -n orbit -o jsonpath='{.spec.template.spec.containers[0].image}{"\n"}'   # …@sha256:…
```

## Task 6: Rollout strategy and rollback

Domain: Application updates

For `greeter` in `orbit`:

- Rolling updates must never take a pod away before its replacement is ready, and may start at most 1 extra pod.
- Run 2 replicas.
- Add the environment variable `COLOR=blue`, then `COLOR=green`. Then roll back so `COLOR=blue` is live again.

### Solution

```bash
oc patch deployment greeter -n orbit --type merge \
  -p '{"spec":{"replicas":2,"strategy":{"type":"RollingUpdate","rollingUpdate":{"maxSurge":1,"maxUnavailable":0}}}}'
oc set env deployment/greeter -n orbit COLOR=blue
oc rollout status deployment/greeter -n orbit
oc set env deployment/greeter -n orbit COLOR=green
oc rollout status deployment/greeter -n orbit

oc rollout history deployment/greeter -n orbit
oc rollout undo deployment/greeter -n orbit        # back to the previous revision (COLOR=blue)
```

### Verify

```bash
oc get deployment greeter -n orbit -o jsonpath='{.spec.strategy}{"\n"}'
oc set env deployment/greeter -n orbit --list      # COLOR=blue
oc get pods -n orbit -l app=greeter                # 2 Running
```

## Task 7: Persistent storage for greeter

Domain: Managing storage

- Find the cluster's default storage class.
- Give `greeter` a 500Mi PVC `greeter-files` from that class, mounted at `/data`.
- A file written to `/data` must survive deleting the pods.

### Solution

```bash
oc get storageclass          # the one marked (default)
oc set volumes deployment/greeter -n orbit --add --name files --type pvc \
  --claim-name greeter-files --claim-size 500Mi --mount-path /data
```

With 2 replicas and a ReadWriteOnce volume, both pods must land on the same node. On a multi-node cluster use `--claim-mode rwx` if the class supports it, or scale to 1.

### Verify

```bash
oc get pvc greeter-files -n orbit                     # Bound
oc exec -n orbit deploy/greeter -- sh -c 'echo saved > /data/test.txt'
oc delete pod -n orbit -l app=greeter
oc exec -n orbit deploy/greeter -- cat /data/test.txt   # saved
```

## Task 8: Service serving certificates

Domain: Network security

- Have OpenShift issue a TLS certificate for service `greeter` (create the service on port 8080 if it doesn't exist) into a secret `greeter-tls`.
- Create a ConfigMap `service-ca` in `orbit` that OpenShift fills with the service CA bundle.
- Mount `greeter-tls` into `greeter` at `/etc/tls` (read-only).

### Solution

```bash
oc expose deployment greeter -n orbit --port 8080
oc annotate service greeter -n orbit service.beta.openshift.io/serving-cert-secret-name=greeter-tls

oc create configmap service-ca -n orbit
oc annotate configmap service-ca -n orbit service.beta.openshift.io/inject-cabundle=true

oc set volumes deployment/greeter -n orbit --add --name tls --type secret \
  --secret-name greeter-tls --mount-path /etc/tls --read-only
```

### Verify

```bash
oc get secret greeter-tls -n orbit -o jsonpath='{.type}{"\n"}'     # kubernetes.io/tls
oc get configmap service-ca -n orbit -o jsonpath='{.data.service-ca\.crt}' | head -2
oc exec -n orbit deploy/greeter -- ls /etc/tls                      # tls.crt tls.key
oc get secret greeter-tls -n orbit -o jsonpath='{.data.tls\.crt}' | base64 -d | openssl x509 -noout -subject
```

## Task 9: HTTPS route

Domain: Network security

- Make `greeter` reachable at `https://greeter-orbit.$APPS` with TLS ended at the router (the cluster's default certificate is fine).
- Plain HTTP to that host must be redirected to HTTPS.

### Solution

```bash
oc create route edge greeter -n orbit --service greeter \
  --hostname "greeter-orbit.$APPS" --insecure-policy Redirect
```

### Verify

```bash
curl -sk "https://greeter-orbit.$APPS"              # Hello, world page
curl -sI "http://greeter-orbit.$APPS" | head -1     # 302
```

## Task 10: Network policies with routes

Domain: Network security

In `orbit`:

- By default, no pod accepts connections.
- Pods in `orbit` can still reach each other.
- The routes from Tasks 9 and 3 keep working (traffic from the ingress routers is allowed).
- Nothing else can connect.

### Solution

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-all
  namespace: orbit
spec:
  podSelector: {}
  policyTypes: [Ingress]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-same-namespace
  namespace: orbit
spec:
  podSelector: {}
  ingress:
  - from:
    - podSelector: {}
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-from-ingress
  namespace: orbit
spec:
  podSelector: {}
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          policy-group.network.openshift.io/ingress: ""
```

```bash
oc apply -f orbit-policies.yaml
```

The `policy-group.network.openshift.io/ingress` label matches the router's namespace, including host-network routers.

### Verify

```bash
curl -sk "https://greeter-orbit.$APPS"                                  # still works
oc exec -n orbit deploy/api -- bash -c "timeout 3 bash -c '</dev/tcp/greeter/8080' && echo open"   # open
oc run nettest -n default --rm -i --restart Never --image registry.access.redhat.com/ubi9/ubi -- \
  bash -c "timeout 3 bash -c '</dev/tcp/greeter.orbit.svc/8080' && echo open || echo blocked"   # blocked
```

## Task 11: Memory-based autoscaling

Domain: Application reliability

- `api` in `orbit` requests `64Mi` memory and `50m` CPU.
- It scales between 3 and 8 replicas, keeping average memory use at 80% of the request.

### Solution

```bash
oc set resources deployment/api -n orbit --requests memory=64Mi,cpu=50m
```

`oc autoscale` only does CPU, so write the HPA:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api
  namespace: orbit
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api
  minReplicas: 3
  maxReplicas: 8
  metrics:
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

```bash
oc apply -f api-hpa.yaml
```

If you later re-apply the Kustomize overlay, it resets `replicas` to 3; that's fine with the HPA's minimum of 3.

### Verify

```bash
oc get hpa api -n orbit           # TARGETS memory: NN%/80%, MINPODS 3, MAXPODS 8
```

## Task 12: A Job that must run to completion

Domain: Application security

- In `orbit`, run a Job `seed` from `registry.access.redhat.com/ubi9/ubi-minimal` that prints `seeding orbit` and exits.
- It must complete 3 times, one pod at a time, and give up after 2 failed retries.

### Solution

```bash
oc create job seed -n orbit --image registry.access.redhat.com/ubi9/ubi-minimal \
  --dry-run=client -o yaml -- echo "seeding orbit" > seed.yaml
```

Add under `spec:` in `seed.yaml`:

```yaml
  completions: 3
  parallelism: 1
  backoffLimit: 2
```

```bash
oc apply -f seed.yaml
```

### Verify

```bash
oc get job seed -n orbit          # COMPLETIONS 3/3
oc logs -n orbit job/seed         # seeding orbit
```

## Task 13: Quota across several projects

Domain: Developer self-service

- Create the project `orbit-staging`.
- Label `orbit` and `orbit-staging` with `team=orbit`.
- Together, all projects labelled `team=orbit` may have at most 25 pods and 20 secrets, through a quota named `orbit-team`.

### Solution

```bash
oc new-project orbit-staging
oc label namespace orbit team=orbit
oc label namespace orbit-staging team=orbit
oc create clusterresourcequota orbit-team \
  --project-label-selector team=orbit --hard pods=25,secrets=20
```

### Verify

```bash
oc describe clusterresourcequota orbit-team     # both namespaces listed, used/hard
oc describe appliedclusterresourcequota -n orbit-staging
```

If `orbit` already has more than 20 secrets, the quota shows it over the limit and new secrets are refused; that's expected.

## Task 14: Operator with manual approval

Domain: Operators

- Install the **Web Terminal** operator from `redhat-operators` for all namespaces, on its default channel.
- Updates must need manual approval. Approve the first install plan yourself.

### Solution

```bash
oc get packagemanifest web-terminal -n openshift-marketplace \
  -o jsonpath='{.status.defaultChannel}{"\n"}'     # e.g. fast
```

`openshift-operators` already has a global OperatorGroup, so only a Subscription is needed:

```yaml
apiVersion: operators.coreos.com/v1alpha1
kind: Subscription
metadata:
  name: web-terminal
  namespace: openshift-operators
spec:
  channel: fast
  name: web-terminal
  source: redhat-operators
  sourceNamespace: openshift-marketplace
  installPlanApproval: Manual
```

```bash
oc apply -f web-terminal-sub.yaml
oc get installplan -n openshift-operators          # APPROVED false
oc patch installplan <name> -n openshift-operators --type merge -p '{"spec":{"approved":true}}'
```

### Verify

```bash
oc get subscription web-terminal -n openshift-operators -o jsonpath='{.spec.installPlanApproval}{"\n"}'   # Manual
oc get csv -n openshift-operators | grep -i web-terminal     # Succeeded
```

## Task 15: A service account for automation

Domain: Application security

- Create a service account `ci-bot` in `orbit` that can create and change resources in `orbit` only.
- Get a token for it, valid for 1 hour, and use it to log in from the command line.

### Solution

```bash
oc create sa ci-bot -n orbit
oc policy add-role-to-user edit -z ci-bot -n orbit
TOKEN=$(oc create token ci-bot -n orbit --duration 1h)
oc login --token "$TOKEN" --server "$(oc whoami --show-server)"
oc whoami                                   # system:serviceaccount:orbit:ci-bot
oc config use-context "$ADMIN_CTX"
```

### Verify

```bash
oc auth can-i create deployments -n orbit --as system:serviceaccount:orbit:ci-bot     # yes
oc auth can-i create deployments -n default --as system:serviceaccount:orbit:ci-bot   # no
```

## After the exam

Pass mark: 70%, about 11 of 15 tasks. Re-run every **Verify** block at the end: a task only counts if it's still true (e.g. Task 10's policies must not have broken Task 9's route).

Clean up:

```bash
helm uninstall orbit-web -n orbit
oc delete project orbit orbit-staging
oc delete clusterresourcequota orbit-team
oc delete group orbit-devs auditors
oc adm policy remove-cluster-role-from-user cluster-reader bob
oc delete subscription web-terminal -n openshift-operators
oc delete csv -n openshift-operators -l operators.coreos.com/web-terminal.openshift-operators
```

To remove the `exam2-users` provider, delete its entry with `oc edit oauth cluster`, then `oc delete secret exam2-htpasswd -n openshift-config`.
