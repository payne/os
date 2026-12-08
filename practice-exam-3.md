# EX280 Practice Exam 3 — Troubleshooting and Operations

Practice exam 3 of 3 ([how they differ](#exams)), and the hardest. A setup script breaks a project, `atlas`, in many ways, and you have **2 hours** — less than the real exam's 3 — for 15 tasks: cluster health checks, node checks, log digging, fixing broken workloads without recreating them, and a security audit. The task statements describe symptoms or end states only. Find the cause yourself with `oc get`, `oc describe`, `oc get events` and `oc logs` before opening a Solution.

Use a practice cluster where you are cluster-admin. Exam 3 does not depend on Exams 1 or 2.

## Before you start

Log in as a cluster admin and set the variables the tasks use:

```bash
oc login -u kubeadmin https://api.<cluster-domain>:6443   # or any cluster-admin
APPS=$(oc get ingresses.config cluster -o jsonpath='{.spec.domain}')
mkdir -p /tmp/exam3
```

Run this setup once, then start the timer. Try not to read it: knowing what it breaks gives the answers away.

```bash
IMG=quay.io/redhattraining/hello-world-nginx:v1.0
UBI=registry.access.redhat.com/ubi9/ubi-minimal
oc new-project atlas
oc create quota atlas-quota --hard requests.memory=1Gi,limits.memory=4Gi
oc create -f - <<'YAML'
apiVersion: v1
kind: LimitRange
metadata: {name: atlas-limits}
spec:
  limits:
  - type: Container
    defaultRequest: {memory: 64Mi}
    default: {memory: 256Mi}
YAML
oc create deployment frontend --image $IMG
oc expose deployment frontend --port 8080 --target-port 80
oc expose service frontend
oc create deployment api --image $IMG
oc set probe deployment/api --readiness --get-url http://:9999/healthz
oc expose deployment api --port 8080
oc create deployment cache --image $IMG
oc set resources deployment/cache --requests memory=2Gi --limits memory=2Gi
oc create deployment reports --image $UBI -- sh -c 'echo "reports for $DB_USER@$DB_HOST"; sleep infinity'
oc patch deployment reports --type json -p '[{"op":"add","path":"/spec/template/spec/containers/0/envFrom","value":[{"secretRef":{"name":"reports-db"}}]}]'
oc create -f - <<'YAML'
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: archive}
spec:
  accessModes: [ReadWriteOnce]
  storageClassName: fast-ssd
  resources: {requests: {storage: 1Gi}}
YAML
oc create deployment archiver --image $UBI -- sleep infinity
oc set volumes deployment/archiver --add --name archive --type pvc --claim-name archive --mount-path /archive
oc create deployment metrics --image $UBI -- sleep infinity
oc patch deployment metrics -p '{"spec":{"template":{"spec":{"nodeSelector":{"disktype":"ssd"}}}}}'
oc create deployment noisy --image $UBI -- sh -c 'for i in 1 2 3; do echo "INFO tick $i"; done; echo "ERROR vault token=AX-4471-QZ"; sleep infinity'
oc create cronjob nightly --image $UBI --schedule '0 2 31 2 *' -- echo nightly
oc patch cronjob nightly -p '{"spec":{"suspend":true}}'
oc create -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: deny-all}
spec: {podSelector: {}, policyTypes: [Ingress]}
YAML
oc adm policy add-scc-to-user privileged -z default -n atlas
```

Rules for the whole exam: do not delete or recreate deployments, services, the quota or the network policy `deny-all`, unless a task says so.

## Task 1: Cluster health report

Domain: Cluster fundamentals and troubleshooting

Write `/tmp/exam3/cluster.txt` containing:

- the cluster version,
- the number of nodes and how many are `Ready`,
- the name of every cluster operator that is not `Available=True`, `Progressing=False`, `Degraded=False` (or the word `none`),
- the node using the most memory right now.

### Solution

```bash
{
  oc get clusterversion -o jsonpath='{.items[0].status.desired.version}{"\n"}'
  echo "nodes: $(oc get nodes --no-headers | wc -l), ready: $(oc get nodes --no-headers | awk '$2=="Ready"' | wc -l)"
  oc get co --no-headers | awk '$3!="True" || $4!="False" || $5!="False" {print $1}' | grep . || echo none
  oc adm top nodes --sort-by memory --no-headers | head -1 | awk '{print $1}'
} > /tmp/exam3/cluster.txt
```

### Verify

```bash
cat /tmp/exam3/cluster.txt
oc get clusterversion; oc get nodes; oc get co; oc adm top nodes
```

## Task 2: Check a node directly

Domain: Cluster fundamentals and troubleshooting

On any one node:

- Confirm the `kubelet` and `crio` services are active, and write their states to `/tmp/exam3/node-services.txt`.
- Save the last 50 lines of that node's kubelet journal to `/tmp/exam3/kubelet.log`.

### Solution

```bash
NODE=$(oc get nodes -o jsonpath='{.items[0].metadata.name}')
oc debug node/$NODE -- chroot /host systemctl is-active kubelet crio > /tmp/exam3/node-services.txt
oc adm node-logs $NODE -u kubelet --tail 50 > /tmp/exam3/kubelet.log
```

### Verify

```bash
cat /tmp/exam3/node-services.txt      # active, active
wc -l /tmp/exam3/kubelet.log          # about 50
```

## Task 3: Collect diagnostics for support

Domain: Cluster fundamentals and troubleshooting

- Gather the resources and logs of project `atlas` into `/tmp/exam3/inspect`, in the format Red Hat support asks for, without running a full must-gather.

### Solution

```bash
oc adm inspect ns/atlas --dest-dir /tmp/exam3/inspect
```

A full cluster capture would be `oc adm must-gather --dest-dir …`; it takes several minutes and isn't needed here.

### Verify

```bash
ls /tmp/exam3/inspect/namespaces/atlas
```

## Task 4: Find the leaked token

Domain: Cluster fundamentals and troubleshooting

- One pod in `atlas` writes an `ERROR` line containing a token to its log. Write just the token (the value after `token=`) to `/tmp/exam3/token.txt`.

### Solution

```bash
for p in $(oc get pods -n atlas -o name); do oc logs -n atlas $p 2>/dev/null | grep -H --label=$p ERROR; done
oc logs -n atlas deploy/noisy | grep -o 'token=[^ ]*' | cut -d= -f2 > /tmp/exam3/token.txt
```

### Verify

```bash
cat /tmp/exam3/token.txt      # AX-4471-QZ
```

## Task 5: frontend returns no page

Domain: Deploying applications

`http://frontend-atlas.$APPS` must show the Hello, world page. Its pods are running. Fix the service; don't recreate it. (Task 6 also affects this route.)

### Solution

```bash
oc get endpoints frontend -n atlas            # endpoints point at :80
oc exec -n atlas deploy/frontend -- curl -sI localhost:80 | head -1     # fails: nothing on 80
oc exec -n atlas deploy/frontend -- curl -sI localhost:8080 | head -1   # 200: the app listens on 8080
oc patch service frontend -n atlas --type json \
  -p '[{"op":"replace","path":"/spec/ports/0/targetPort","value":8080}]'
```

### Verify

```bash
oc get endpoints frontend -n atlas            # …:8080
```

The route still fails until Task 6 is done.

## Task 6: Routes blocked by a network policy

Domain: Network security

The `deny-all` policy in `atlas` must stay. Make the `atlas` routes work again, and let `atlas` pods reach each other, without allowing traffic from other projects.

### Solution

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-from-ingress
  namespace: atlas
spec:
  podSelector: {}
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          policy-group.network.openshift.io/ingress: ""
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-same-namespace
  namespace: atlas
spec:
  podSelector: {}
  ingress:
  - from:
    - podSelector: {}
```

```bash
oc apply -f atlas-policies.yaml
```

### Verify

```bash
curl -s "http://frontend-atlas.$APPS"         # Hello, world page (with Task 5 done)
oc get networkpolicy -n atlas                 # deny-all still there
```

## Task 7: api never becomes ready

Domain: Application reliability

The `api` pods run but never become ready, so service `api` has no endpoints. Fix it so readiness is checked with an HTTP GET of `/` on the port the app actually uses.

### Solution

```bash
oc describe pod -n atlas -l app=api | grep -A3 Readiness     # :9999/healthz, connection refused
oc set probe deployment/api -n atlas --readiness --get-url http://:8080/
```

### Verify

```bash
oc get pods -n atlas -l app=api               # READY 1/1
oc get endpoints api -n atlas
```

## Task 8: cache has no pods

Domain: Developer self-service

Deployment `cache` shows `0/1` ready and no pod exists. Make it run with a memory request of `256Mi` and limit of `512Mi`. Do not change the quota.

### Solution

```bash
oc get events -n atlas --field-selector reason=FailedCreate     # exceeded quota: requests.memory
oc describe quota atlas-quota -n atlas
oc set resources deployment/cache -n atlas --requests memory=256Mi --limits memory=512Mi
```

### Verify

```bash
oc get pods -n atlas -l app=cache             # Running
oc describe quota atlas-quota -n atlas        # under the hard limits
```

## Task 9: reports won't start

Domain: Managing storage

The `reports` pods are stuck in `CreateContainerConfigError`. It expects its database settings as `DB_HOST=db.atlas.svc` and `DB_USER=reports`. Provide them the way the deployment expects; don't edit the deployment.

### Solution

```bash
oc describe pod -n atlas -l app=reports | grep -i error     # secret "reports-db" not found
oc create secret generic reports-db -n atlas \
  --from-literal DB_HOST=db.atlas.svc --from-literal DB_USER=reports
```

The kubelet retries on its own; `oc rollout restart deployment/reports -n atlas` makes it immediate.

### Verify

```bash
oc get pods -n atlas -l app=reports           # Running
oc logs -n atlas deploy/reports               # reports for reports@db.atlas.svc
```

## Task 10: archiver is Pending

Domain: Managing storage

`archiver` is `Pending`. It must run with a 1Gi ReadWriteOnce volume named `archive` from the cluster's default storage class, mounted where it is now.

### Solution

```bash
oc describe pvc archive -n atlas          # storageclass "fast-ssd" not found
oc get storageclass                       # find the (default)
```

`storageClassName` can't be changed on a PVC, so replace the claim:

```bash
oc scale deployment/archiver -n atlas --replicas 0
oc delete pvc archive -n atlas
oc create -f - <<'YAML'
apiVersion: v1
kind: PersistentVolumeClaim
metadata: {name: archive, namespace: atlas}
spec:
  accessModes: [ReadWriteOnce]
  resources: {requests: {storage: 1Gi}}
YAML
oc scale deployment/archiver -n atlas --replicas 1
```

Leaving out `storageClassName` uses the default class.

### Verify

```bash
oc get pvc archive -n atlas               # Bound (or WaitForFirstConsumer until the pod starts)
oc get pods -n atlas -l app=archiver      # Running
```

## Task 11: metrics can't be scheduled

Domain: Cluster fundamentals and troubleshooting

`metrics` is `Pending`. It must run on one of your worker nodes. Don't change the deployment.

### Solution

```bash
oc describe pod -n atlas -l app=metrics | grep -A2 Events     # didn't match node selector
oc get deployment metrics -n atlas -o jsonpath='{.spec.template.spec.nodeSelector}{"\n"}'   # disktype=ssd
NODE=$(oc get nodes -l node-role.kubernetes.io/worker -o jsonpath='{.items[0].metadata.name}')
oc label node $NODE disktype=ssd
```

### Verify

```bash
oc get nodes -l disktype=ssd
oc get pods -n atlas -l app=metrics -o wide     # Running on that node
```

## Task 12: nightly CronJob never runs

Domain: Application security

CronJob `nightly` must run every day at 02:00 and must not be suspended.

### Solution

```bash
oc get cronjob nightly -n atlas               # SCHEDULE 0 2 31 2 * (Feb 31 never comes), SUSPEND True
oc patch cronjob nightly -n atlas --type merge -p '{"spec":{"schedule":"0 2 * * *","suspend":false}}'
```

### Verify

```bash
oc get cronjob nightly -n atlas               # 0 2 * * *, SUSPEND False
oc create job nightly-test --from cronjob/nightly -n atlas && oc logs -n atlas job/nightly-test
```

## Task 13: Security audit

Domain: Application security

- Something in `atlas` was given more power than it needs: find which SCC grant was added for the project and remove it.
- No pod in `atlas` may be left running under that SCC.

### Solution

```bash
oc adm policy who-can use scc privileged | grep atlas         # system:serviceaccount:atlas:default
oc get pods -n atlas -o custom-columns=NAME:.metadata.name,SCC:.metadata.annotations.openshift\\.io/scc
oc adm policy remove-scc-from-user privileged -z default -n atlas
```

Pods keep the SCC they were admitted with; restart any that show `privileged`:

```bash
for d in $(oc get deploy -n atlas -o name); do oc rollout restart $d -n atlas; done
```

### Verify

```bash
oc adm policy who-can use scc privileged | grep atlas         # nothing
oc get pods -n atlas -o custom-columns=NAME:.metadata.name,SCC:.metadata.annotations.openshift\\.io/scc   # restricted-v2
```

## Task 14: A read-only pod auditor

Domain: Authentication and authorization

- User `auditor` must be able to get, list and watch pods and read pod logs in every project, and nothing else, through a cluster role named `pod-reader`.

### Solution

```bash
oc create clusterrole pod-reader --verb get,list,watch --resource pods,pods/log
oc adm policy add-cluster-role-to-user pod-reader auditor
```

### Verify

```bash
oc auth can-i list pods -A --as auditor                    # yes
oc auth can-i get pods --subresource log -n atlas --as auditor   # yes
oc auth can-i delete pods -n atlas --as auditor            # no
oc auth can-i list secrets -n atlas --as auditor           # no
```

## Task 15: HTTPS only for frontend

Domain: Network security

- Change the existing route `frontend` (don't delete it) so it serves HTTPS with TLS ended at the router, and redirects plain HTTP to HTTPS.

### Solution

```bash
oc patch route frontend -n atlas --type merge \
  -p '{"spec":{"tls":{"termination":"edge","insecureEdgeTerminationPolicy":"Redirect"}}}'
```

### Verify

```bash
curl -sk "https://frontend-atlas.$APPS"             # Hello, world page
curl -sI "http://frontend-atlas.$APPS" | head -1    # 302
```

## After the exam

Pass mark: 70%, about 11 of 15 tasks. Finishing in 2 hours means you have an hour to spare on the real exam. Check the whole project at the end — every pod in `atlas` should be `Running` and ready:

```bash
oc get pods,endpoints,pvc,route -n atlas
oc get events -n atlas --field-selector type=Warning
```

Clean up:

```bash
oc delete project atlas
oc delete clusterrole pod-reader
oc label node -l disktype=ssd disktype-
rm -rf /tmp/exam3
```
