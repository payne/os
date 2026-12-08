# EX280 Practice Exam 1 — Foundations

Practice exam 1 of 3 ([how they differ](#exams)). A hands-on practice exam in the style of EX280: 17 tasks to do on a real cluster in **3 hours**, no notes beyond the product docs and `oc … --help`. Start the timer, work through the tasks in order (later tasks build on earlier ones), and tick **Done** on each one you finish. Every task has a hidden **Solution** and a **Verify** card — try it yourself before opening them.

You need a practice OpenShift 4.14+ cluster where you can log in as `kubeadmin` (or another cluster-admin), for example OpenShift Local (CRC) or a DO280 lab. Do not use a shared or production cluster: Task 2 removes `kubeadmin`.

## Before you start

Log in as a cluster admin and set the variables the tasks use:

```bash
oc login -u kubeadmin https://api.<cluster-domain>:6443
APPS=$(oc get ingresses.config cluster -o jsonpath='{.spec.domain}')
echo "$APPS"          # e.g. apps.ocp4.example.com
```

Run this setup once. It creates a broken application for Task 16 — don't read it closely if you want the troubleshooting task to be a surprise.

```bash
oc new-project troubleshoot
oc create deployment web --image quay.io/redhattraining/hello-world-nginx:v1.0 -n troubleshoot
oc expose deployment web --port 8080 -n troubleshoot
oc expose service web -n troubleshoot
oc set image deployment/web hello-world-nginx=quay.io/redhattraining/hello-world-nginx:v9.9 -n troubleshoot
oc patch service web -n troubleshoot -p '{"spec":{"selector":{"app":"webapp"}}}'
```

Users for the whole exam (all with password `ex280pass`): `ada`, `linus`, `grace`, `ken`, `dennis`.

## Task 1: Configure an HTPasswd identity provider

Domain: Authentication and authorization

- Create an HTPasswd identity provider named `ex280-users`.
- It must use a secret named `ex280-htpasswd` in the `openshift-config` namespace.
- The users `ada`, `linus`, `grace`, `ken` and `dennis` can all log in with the password `ex280pass`.

### Solution

```bash
htpasswd -c -B -b /tmp/ex280.htpasswd ada ex280pass
for u in linus grace ken dennis; do htpasswd -B -b /tmp/ex280.htpasswd "$u" ex280pass; done

oc create secret generic ex280-htpasswd -n openshift-config \
  --from-file htpasswd=/tmp/ex280.htpasswd
```

`oc edit oauth cluster` and add the provider under `spec` (keep any providers already listed), or apply this if there are none:

```yaml
apiVersion: config.openshift.io/v1
kind: OAuth
metadata:
  name: cluster
spec:
  identityProviders:
  - name: ex280-users
    mappingMethod: claim
    type: HTPasswd
    htpasswd:
      fileData:
        name: ex280-htpasswd
```

The authentication operator rolls out new `oauth-openshift` pods; wait for them before testing.

### Verify

```bash
oc get pods -n openshift-authentication -w     # wait for the new pods to be Running
oc login -u grace -p ex280pass
oc whoami                                       # grace
oc login -u kubeadmin                           # back to admin
```

## Task 2: Cluster administrators and project creation

Domain: Authentication and authorization

- Make `ada` a cluster administrator.
- After confirming `ada` works, remove the `kubeadmin` user. Do the rest of the exam as `ada`.
- Ordinary users must no longer be able to create projects.
- `linus` must still be able to create projects.

### Solution

```bash
oc adm policy add-cluster-role-to-user cluster-admin ada
oc login -u ada -p ex280pass
oc get nodes                                     # proves ada is cluster-admin

oc delete secret kubeadmin -n kube-system        # only once ada works!

oc annotate clusterrolebinding self-provisioners \
  rbac.authorization.kubernetes.io/autoupdate=false --overwrite
oc adm policy remove-cluster-role-from-group self-provisioner system:authenticated:oauth
oc adm policy add-cluster-role-to-user self-provisioner linus
```

Setting `autoupdate=false` stops the API server restoring the default binding on restart.

### Verify

```bash
oc get clusterrolebinding self-provisioners -o wide   # no system:authenticated:oauth
oc adm policy who-can create projectrequests | grep -E 'linus|system:authenticated'
oc login -u grace -p ex280pass && oc new-project grace-test   # Forbidden
oc login -u linus -p ex280pass && oc new-project linus-test && oc delete project linus-test
oc login -u ada -p ex280pass
```

## Task 3: Groups, projects and roles

Domain: Authentication and authorization

- Create the projects `apollo` and `gemini`.
- Create group `dev-team` with `grace` and `ken`, and group `qa-team` with `dennis`.
- `dev-team` can create and change resources in `apollo` (but not manage its permissions).
- `qa-team` can only view `apollo` and `gemini`.
- `linus` administers `gemini`.

### Solution

```bash
oc new-project apollo
oc new-project gemini

oc adm groups new dev-team grace ken
oc adm groups new qa-team dennis

oc policy add-role-to-group edit dev-team -n apollo
oc policy add-role-to-group view qa-team -n apollo
oc policy add-role-to-group view qa-team -n gemini
oc policy add-role-to-user admin linus -n gemini
```

### Verify

```bash
oc get groups
oc get rolebindings -n apollo -o wide
oc get rolebindings -n gemini -o wide
oc auth can-i create deployments -n apollo --as grace --as-group dev-team     # yes
oc auth can-i create rolebindings -n apollo --as grace --as-group dev-team    # no
oc auth can-i create pods -n gemini --as dennis --as-group qa-team            # no
oc auth can-i get pods -n gemini --as dennis --as-group qa-team               # yes
```

## Task 4: Quotas and limit ranges for apollo

Domain: Developer self-service

- Create a resource quota `apollo-quota` in `apollo`: at most 10 pods, requests of 2 CPUs and 2 GiB memory, limits of 4 CPUs and 4 GiB memory.
- Create a limit range `apollo-limits` in `apollo` so every container gets a default request of `100m` CPU / `128Mi` memory and a default limit of `300m` CPU / `256Mi` memory. No container may use more than 1 CPU or `1Gi` memory.

### Solution

```bash
oc create quota apollo-quota -n apollo \
  --hard=pods=10,requests.cpu=2,requests.memory=2Gi,limits.cpu=4,limits.memory=4Gi
```

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: apollo-limits
  namespace: apollo
spec:
  limits:
  - type: Container
    defaultRequest:
      cpu: 100m
      memory: 128Mi
    default:
      cpu: 300m
      memory: 256Mi
    max:
      cpu: "1"
      memory: 1Gi
```

```bash
oc apply -f apollo-limits.yaml
```

### Verify

```bash
oc describe quota apollo-quota -n apollo
oc describe limitrange apollo-limits -n apollo
```

## Task 5: Default project template

Domain: Developer self-service

- Every new project must automatically get a limit range named `default-limits` with a default request of `50m` CPU / `64Mi` memory and a default limit of `200m` CPU / `256Mi` memory.
- Existing projects are not changed.

### Solution

```bash
oc adm create-bootstrap-project-template -o yaml > /tmp/project-template.yaml
```

Add this to the template's `objects:` list:

```yaml
- apiVersion: v1
  kind: LimitRange
  metadata:
    name: default-limits
    namespace: ${PROJECT_NAME}
  spec:
    limits:
    - type: Container
      defaultRequest:
        cpu: 50m
        memory: 64Mi
      default:
        cpu: 200m
        memory: 256Mi
```

```bash
oc create -f /tmp/project-template.yaml -n openshift-config
oc patch project.config.openshift.io/cluster --type merge \
  -p '{"spec":{"projectRequestTemplate":{"name":"project-request"}}}'
oc get pods -n openshift-apiserver -w     # wait for the new apiserver pods
```

### Verify

```bash
oc new-project template-test
oc get limitrange -n template-test        # default-limits
oc delete project template-test
```

## Task 6: Deploy and expose an application

Domain: Deploying applications

As `grace`, in `apollo`:

- Create a deployment `hello` from `quay.io/redhattraining/hello-world-nginx:v1.0` with 3 replicas.
- Expose it with a service `hello` on port 8080.
- Expose it with a route reachable at `http://hello-apollo.$APPS`.

### Solution

```bash
oc login -u grace -p ex280pass
oc project apollo
oc create deployment hello --image quay.io/redhattraining/hello-world-nginx:v1.0 --replicas 3
oc expose deployment hello --port 8080
oc expose service hello --hostname "hello-apollo.$APPS"
oc login -u ada -p ex280pass
```

### Verify

```bash
oc get deployment,svc,route -n apollo
oc get pods -n apollo -o wide            # 3 Running; the limit range gave them requests/limits
curl -s "http://hello-apollo.$APPS"      # Hello, world page
```

## Task 7: Health probes and resources

Domain: Application reliability

For deployment `hello` in `apollo`:

- Readiness probe: HTTP GET `/` on port 8080, initial delay 5 s.
- Liveness probe: TCP socket on port 8080, initial delay 15 s.
- Requests: `100m` CPU, `64Mi` memory. Limits: `250m` CPU, `128Mi` memory.

### Solution

```bash
oc set probe deployment/hello -n apollo --readiness \
  --get-url http://:8080/ --initial-delay-seconds 5
oc set probe deployment/hello -n apollo --liveness \
  --open-tcp 8080 --initial-delay-seconds 15
oc set resources deployment/hello -n apollo \
  --requests cpu=100m,memory=64Mi --limits cpu=250m,memory=128Mi
```

### Verify

```bash
oc get deployment hello -n apollo -o jsonpath='{.spec.template.spec.containers[0].readinessProbe}{"\n"}{.spec.template.spec.containers[0].livenessProbe}{"\n"}{.spec.template.spec.containers[0].resources}{"\n"}'
oc rollout status deployment/hello -n apollo
```

## Task 8: Autoscaling

Domain: Application reliability

- Deployment `hello` in `apollo` must scale automatically between 2 and 6 replicas, targeting 70% average CPU use.

### Solution

```bash
oc autoscale deployment/hello -n apollo --min 2 --max 6 --cpu-percent 70
```

### Verify

```bash
oc get hpa -n apollo        # TARGETS shows a % once metrics arrive (not <unknown>)
```

`<unknown>` that never clears usually means the pods have no CPU request — Task 7 set one.

## Task 9: Database with persistent storage

Domain: Managing storage

As `linus`, in `gemini`:

- Create a secret `mysql-creds` with `MYSQL_USER=app`, `MYSQL_PASSWORD=apppass`, `MYSQL_DATABASE=items`, `MYSQL_ROOT_PASSWORD=rootpass`.
- Create a deployment `db` from `registry.redhat.io/rhel9/mysql-80` that takes its environment from that secret.
- Store the data on a 1 GiB ReadWriteOnce PVC named `db-data` mounted at `/var/lib/mysql/data`.
- Use the `Recreate` deployment strategy so a new pod never waits for the old one's volume.
- Expose it with a service `db` on port 3306.

### Solution

```bash
oc login -u linus -p ex280pass
oc project gemini
oc create secret generic mysql-creds \
  --from-literal MYSQL_USER=app --from-literal MYSQL_PASSWORD=apppass \
  --from-literal MYSQL_DATABASE=items --from-literal MYSQL_ROOT_PASSWORD=rootpass
oc create deployment db --image registry.redhat.io/rhel9/mysql-80
oc patch deployment db --type merge -p '{"spec":{"strategy":{"type":"Recreate","rollingUpdate":null}}}'
oc set env deployment/db --from secret/mysql-creds
oc set volumes deployment/db --add --name db-data --type pvc \
  --claim-name db-data --claim-size 1Gi --claim-mode rwo --mount-path /var/lib/mysql/data
oc expose deployment db --port 3306
oc login -u ada -p ex280pass
```

### Verify

```bash
oc get pvc db-data -n gemini                    # Bound
oc get pods -n gemini                           # db-… Running
oc exec -n gemini deploy/db -- mysql -uapp -papppass items -e 'select 1'
oc delete pod -n gemini -l app=db               # data survives the new pod
```

## Task 10: Configuration from a ConfigMap

Domain: Managing storage

- Create a ConfigMap `hello-settings` in `apollo` with `GREETING=Hello from Apollo` and `MODE=practice`.
- Add both keys to deployment `hello` as environment variables.
- Also mount the ConfigMap as files under `/etc/hello`.

### Solution

```bash
oc create configmap hello-settings -n apollo \
  --from-literal GREETING='Hello from Apollo' --from-literal MODE=practice
oc set env deployment/hello -n apollo --from configmap/hello-settings
oc set volumes deployment/hello -n apollo --add --name settings \
  --type configmap --configmap-name hello-settings --mount-path /etc/hello
```

### Verify

```bash
oc rollout status deployment/hello -n apollo
oc exec -n apollo deploy/hello -- env | grep -E 'GREETING|MODE'
oc exec -n apollo deploy/hello -- cat /etc/hello/GREETING
```

## Task 11: Secure route with a custom certificate

Domain: Network security

- Create a self-signed certificate for `hello-secure-apollo.$APPS`.
- Create an edge route `hello-secure` in `apollo` for service `hello` with that certificate.
- Plain HTTP requests to that host must be redirected to HTTPS.

### Solution

```bash
openssl req -x509 -newkey rsa:2048 -nodes -days 30 \
  -keyout /tmp/hello.key -out /tmp/hello.crt -subj "/CN=hello-secure-apollo.$APPS"
oc create route edge hello-secure -n apollo --service hello \
  --hostname "hello-secure-apollo.$APPS" \
  --key /tmp/hello.key --cert /tmp/hello.crt --insecure-policy Redirect
```

### Verify

```bash
curl -sk "https://hello-secure-apollo.$APPS"                    # Hello, world page
curl -sI "http://hello-secure-apollo.$APPS" | head -1           # 302
curl -svk "https://hello-secure-apollo.$APPS" 2>&1 | grep subject  # CN=hello-secure-apollo…
```

## Task 12: Network policies

Domain: Network security

In `gemini`:

- Block all incoming traffic to every pod by default.
- Allow only the `hello` pods in `apollo` to reach the `db` pods, on TCP 3306.

### Solution

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-all
  namespace: gemini
spec:
  podSelector: {}
  policyTypes:
  - Ingress
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-apollo-hello-to-db
  namespace: gemini
spec:
  podSelector:
    matchLabels:
      app: db
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: apollo
      podSelector:
        matchLabels:
          app: hello
    ports:
    - protocol: TCP
      port: 3306
```

```bash
oc apply -f gemini-policies.yaml
```

Note `namespaceSelector` and `podSelector` are in the **same** `from` item (AND). Two separate items (`- namespaceSelector…` and `- podSelector…`) would mean OR.

### Verify

```bash
oc get networkpolicy -n gemini
# from apollo/hello: open
oc exec -n apollo deploy/hello -- bash -c "timeout 3 bash -c '</dev/tcp/db.gemini.svc/3306' && echo open || echo blocked"
# from anywhere else: blocked
oc run nettest -n default --rm -i --restart Never --image registry.access.redhat.com/ubi9/ubi -- \
  bash -c "timeout 3 bash -c '</dev/tcp/db.gemini.svc/3306' && echo open || echo blocked"
```

## Task 13: Non-HTTP access with a NodePort

Domain: Non-HTTP services

- Create a service `hello-nodeport` in `apollo` of type `NodePort` that sends node port `30080` to port 8080 of the `hello` pods.

### Solution

```bash
oc create service nodeport hello-nodeport -n apollo --tcp 8080:8080 --node-port 30080
oc set selector service/hello-nodeport -n apollo app=hello
```

Or `oc expose deployment hello --name hello-nodeport --type NodePort --port 8080 -n apollo`, then `oc edit svc hello-nodeport` to set `nodePort: 30080`.

### Verify

```bash
oc get svc hello-nodeport -n apollo            # 8080:30080/TCP
oc get endpoints hello-nodeport -n apollo      # pod IPs listed
NODE=$(oc get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
curl -s "http://$NODE:30080"                    # from a host that can reach the node
```

## Task 14: Security context constraints

Domain: Application security

- In a new project `legacy`, create a deployment `legacy-web` from `docker.io/library/nginx:stable`.
- It fails under the default SCC. Make it run without changing the image: create a service account `legacy-sa`, let it use the `anyuid` SCC, and run the deployment as that service account.

### Solution

```bash
oc new-project legacy
oc create deployment legacy-web --image docker.io/library/nginx:stable
oc logs deploy/legacy-web          # permission denied / CrashLoopBackOff

oc get pod -l app=legacy-web -o yaml | oc adm policy scc-subject-review -f -   # suggests anyuid
oc create sa legacy-sa
oc adm policy add-scc-to-user anyuid -z legacy-sa
oc set serviceaccount deployment/legacy-web legacy-sa
```

### Verify

```bash
oc get pods -n legacy                                   # Running
oc get pod -n legacy -l app=legacy-web \
  -o jsonpath='{.items[0].metadata.annotations.openshift\.io/scc}{"\n"}'   # anyuid
```

## Task 15: Service account API access and a CronJob

Domain: Application security

In `apollo`:

- Create a service account `pod-auditor` that can read (but not change) resources in `apollo`.
- Create a CronJob `pod-audit` that runs every 30 minutes as `pod-auditor`, using `registry.redhat.io/openshift4/ose-cli:latest`, and runs `oc get pods -n apollo`.

### Solution

```bash
oc create sa pod-auditor -n apollo
oc policy add-role-to-user view -z pod-auditor -n apollo
oc create cronjob pod-audit -n apollo --image registry.redhat.io/openshift4/ose-cli:latest \
  --schedule '*/30 * * * *' -- oc get pods -n apollo
oc patch cronjob pod-audit -n apollo --type merge \
  -p '{"spec":{"jobTemplate":{"spec":{"template":{"spec":{"serviceAccountName":"pod-auditor"}}}}}}'
```

### Verify

```bash
oc auth can-i list pods -n apollo --as system:serviceaccount:apollo:pod-auditor     # yes
oc auth can-i delete pods -n apollo --as system:serviceaccount:apollo:pod-auditor   # no
oc create job audit-now --from cronjob/pod-audit -n apollo
oc logs -n apollo job/audit-now                 # the pod list
oc delete job audit-now -n apollo
```

## Task 16: Troubleshoot a broken application

Domain: Cluster fundamentals and troubleshooting

The setup script created a deployment `web` in project `troubleshoot`, exposed with a route. It doesn't work. Fix it so `http://web-troubleshoot.$APPS` shows the Hello, world page. Do not delete and recreate the deployment, service or route.

### Solution

Two faults:

```bash
oc get pods -n troubleshoot                 # ImagePullBackOff
oc describe pod -n troubleshoot -l app=web  # tag v9.9 not found
oc set image deployment/web hello-world-nginx=quay.io/redhattraining/hello-world-nginx:v1.0 -n troubleshoot

oc get endpoints web -n troubleshoot        # <none>: the service selects nothing
oc get svc web -n troubleshoot -o jsonpath='{.spec.selector}{"\n"}'   # app=webapp
oc set selector service/web app=web -n troubleshoot
```

### Verify

```bash
oc get pods,endpoints -n troubleshoot
curl -s "http://web-troubleshoot.$APPS"
```

## Task 17: Install an operator

Domain: Operators

- Install the **File Integrity Operator** from the `redhat-operators` catalog into the namespace `openshift-file-integrity`, on its default channel, with automatic updates.

### Solution

```bash
oc get packagemanifest file-integrity-operator -n openshift-marketplace \
  -o jsonpath='{.status.defaultChannel}{"\n"}'      # e.g. stable
oc create namespace openshift-file-integrity
```

```yaml
apiVersion: operators.coreos.com/v1
kind: OperatorGroup
metadata:
  name: file-integrity-operator
  namespace: openshift-file-integrity
spec:
  targetNamespaces:
  - openshift-file-integrity
---
apiVersion: operators.coreos.com/v1alpha1
kind: Subscription
metadata:
  name: file-integrity-operator
  namespace: openshift-file-integrity
spec:
  channel: stable
  name: file-integrity-operator
  source: redhat-operators
  sourceNamespace: openshift-marketplace
  installPlanApproval: Automatic
```

```bash
oc apply -f file-integrity.yaml
```

The web console route (Operators → OperatorHub) is just as valid on the exam.

### Verify

```bash
oc get subscription,installplan -n openshift-file-integrity
oc get csv -n openshift-file-integrity          # PHASE Succeeded
oc get pods -n openshift-file-integrity
```

## After the exam

Score yourself: EX280 is graded on the final state of the cluster, and the pass mark is 210/300 (70%) — here, 12 of 17 tasks. Re-run every task's **Verify** commands; a task only counts if all of its requirements hold at the end (e.g. Task 10's rollout must not have broken Task 7's probes).

Clean up the practice projects:

```bash
oc delete project apollo gemini legacy troubleshoot openshift-file-integrity
```
