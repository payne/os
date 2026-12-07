# Commands Quiz — EX280

Practice for [commands.md](commands.md). The site grades it in your browser and saves your answers and score in `localStorage`.

Format: `##` = exam domain, `###` = one question.

- Multiple choice: `- [ ]` wrong, `- [x]` right (more than one `[x]` = select all that apply).
- Type the command: `- [=] answer` lists an accepted answer; add one line per accepted form. Spacing and a leading `$ ` are ignored. If your answer is right but written differently, use **Count as correct**.
- Text after the options is the explanation shown after you check.
- Every question starts with an `Added: <ISO 8601 date-time>` line (e.g. `Added: 2026-12-06T19:54:51-06:00`) so new questions are easy to spot. The quiz can show the newest first or only recent ones, and **Export JSON** downloads your answers and answer history.

## Cluster Access & Inspection

### Type the command that prints the web console URL.
Added: 2026-12-06T19:54:51-06:00
- [=] oc whoami --show-console

### Type the command that lists cluster operators.
Added: 2026-12-06T19:54:51-06:00
- [=] oc get clusteroperators
- [=] oc get co

### Which command shows every field under a route's TLS settings, with nesting?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc describe route --tls`
- [x] `oc explain route.spec.tls --recursive`
- [ ] `oc api-resources route.spec.tls`
- [ ] `oc get route -o tls`

`oc explain` works offline from the cluster's API schema, so you can use it during the exam.

### Type the command that lists events in the current namespace, oldest first.
Added: 2026-12-06T19:54:51-06:00
- [=] oc get events --sort-by=.metadata.creationTimestamp
- [=] oc get events --sort-by='.metadata.creationTimestamp'
- [=] oc get events --sort-by .metadata.creationTimestamp

### You are in `oc debug node/worker-1`. What must you run before host commands like `systemctl` work?
Added: 2026-12-06T19:54:51-06:00
- [ ] `sudo -i`
- [x] `chroot /host`
- [ ] `oc rsh`
- [ ] `mount /host`

The debug pod mounts the node's root filesystem at `/host`.

### Which command starts a copy of a failing deployment's pod with a shell instead of the normal command?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc rsh deployment/web`
- [ ] `oc exec deployment/web -- sh`
- [x] `oc debug deployment/web`
- [ ] `oc attach deployment/web`

## Deploying Applications

### Type the command that creates project `myproj`.
Added: 2026-12-06T19:54:51-06:00
- [=] oc new-project myproj

### What does `oc process` do with a template?
Added: 2026-12-06T19:54:51-06:00
- [ ] Creates the objects in the cluster directly
- [x] Fills in the parameters and prints the resulting objects
- [ ] Validates the template and nothing else
- [ ] Copies the template into the `openshift` namespace

Pipe it to `oc apply -f -` to create the objects.

### Type the command that scales deployment `web` to 3 replicas.
Added: 2026-12-06T19:54:51-06:00
- [=] oc scale deployment/web --replicas=3
- [=] oc scale deployment web --replicas=3
- [=] oc scale deploy/web --replicas=3
- [=] oc scale --replicas=3 deployment/web
- [=] oc scale --replicas=3 deployment web

### Which Helm command rolls a release back to revision 1?
Added: 2026-12-06T19:54:51-06:00
- [ ] `helm undo myrel 1`
- [ ] `helm upgrade myrel --revision 1`
- [x] `helm rollback myrel 1`
- [ ] `helm history myrel --set 1`

## Storage

### Which command adds a 1Gi RWO PVC named `data` to deployment `web`, mounted at `/var/lib/data`?
Added: 2026-12-06T19:54:51-06:00
- [x] `oc set volumes deployment/web --add --name=data --type=pvc --claim-size=1Gi --claim-mode=rwo --mount-path=/var/lib/data`
- [ ] `oc create pvc data --size=1Gi --mount=/var/lib/data deployment/web`
- [ ] `oc set storage deployment/web --pvc=data:1Gi:/var/lib/data`
- [ ] `oc attach pvc/data deployment/web --path=/var/lib/data`

`oc set volumes --add --type=pvc` creates the claim if `--claim-size` is given.

### Type the command that adds all keys of ConfigMap `web-cm` as environment variables on deployment `web`.
Added: 2026-12-06T19:54:51-06:00
- [=] oc set env deployment/web --from=configmap/web-cm
- [=] oc set env deployment/web --from configmap/web-cm
- [=] oc set env deploy/web --from=configmap/web-cm
- [=] oc set env --from=configmap/web-cm deployment/web

### Which command creates a generic secret from literal values?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc create secret tls db --from-literal=password=pw`
- [x] `oc create secret generic db --from-literal=password=pw`
- [ ] `oc create configmap db --secret --from-literal=password=pw`
- [ ] `oc set data secret/db password=pw --create`

## Application Reliability

### Which command adds an HTTP readiness probe on port 8080, path `/healthz`?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc set probe deployment/web --liveness --open-tcp=8080`
- [x] `oc set probe deployment/web --readiness --get-url=http://:8080/healthz`
- [ ] `oc set readiness deployment/web --url=/healthz --port=8080`
- [ ] `oc set probe deployment/web --readiness -- curl :8080/healthz`

### Type the command that creates an HPA for deployment `web`: 2–10 replicas at 75% CPU.
Added: 2026-12-06T19:54:51-06:00
- [=] oc autoscale deployment/web --min=2 --max=10 --cpu-percent=75
- [=] oc autoscale deployment web --min=2 --max=10 --cpu-percent=75
- [=] oc autoscale deploy/web --min=2 --max=10 --cpu-percent=75

### Which command sets requests and limits on deployment `web`?
Added: 2026-12-06T19:54:51-06:00
- [x] `oc set resources deployment/web --requests=cpu=100m,memory=128Mi --limits=cpu=500m,memory=256Mi`
- [ ] `oc set limits deployment/web cpu=500m memory=256Mi`
- [ ] `oc create quota web --hard=cpu=500m,memory=256Mi`
- [ ] `oc adm top deployment/web --limits=cpu=500m`

## Application Updates

### Type the command that imports `quay.io/org/myapp:1.0` into image stream tag `myapp:1.0`.
Added: 2026-12-06T19:54:51-06:00
- [=] oc import-image myapp:1.0 --from=quay.io/org/myapp:1.0 --confirm
- [=] oc import-image myapp:1.0 --confirm --from=quay.io/org/myapp:1.0

### Which flag makes an image stream re-import its tag from the source registry periodically?
Added: 2026-12-06T19:54:51-06:00
- [ ] `--watch`
- [ ] `--reference-policy=local`
- [x] `--scheduled`
- [ ] `--insecure`

### Type the command that points `myapp:prod` at whatever `myapp:1.0` points to.
Added: 2026-12-06T19:54:51-06:00
- [=] oc tag myapp:1.0 myapp:prod

### Which command lets a plain Deployment use the image stream name `myapp` as its image?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc set triggers deployment/web --from-image=myapp`
- [x] `oc set image-lookup myapp`
- [ ] `oc tag myapp --local`
- [ ] `oc import-image myapp --lookup`

### Type the command that rolls deployment `web` back to revision 2.
Added: 2026-12-06T19:54:51-06:00
- [=] oc rollout undo deployment/web --to-revision=2
- [=] oc rollout undo deployment web --to-revision=2
- [=] oc rollout undo deploy/web --to-revision=2

## Authentication & Authorization

### Which `htpasswd` flags create a new file, use bcrypt, and take the password on the command line?
Added: 2026-12-06T19:54:51-06:00
- [ ] `-D -B -b`
- [x] `-c -B -b`
- [ ] `-n -m -b`
- [ ] `-c -s -i`

Drop `-c` when adding to an existing file — it would overwrite it. `-D` deletes a user.

### Type the command that writes the `htpass-secret` contents from `openshift-config` into `/tmp`.
Added: 2026-12-06T19:54:51-06:00
- [=] oc extract secret/htpass-secret -n openshift-config --to=/tmp --confirm
- [=] oc extract secret/htpass-secret -n openshift-config --to /tmp --confirm
- [=] oc extract -n openshift-config secret/htpass-secret --to=/tmp --confirm

### After editing `/tmp/htpasswd`, which command updates the secret?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc create secret generic htpass-secret --from-file=htpasswd=/tmp/htpasswd -n openshift-config`
- [x] `oc set data secret/htpass-secret --from-file=htpasswd=/tmp/htpasswd -n openshift-config`
- [ ] `oc apply -f /tmp/htpasswd -n openshift-config`
- [ ] `oc replace secret htpass-secret /tmp/htpasswd`

`oc create` fails because the secret already exists.

### Type the command that makes user `admin` a cluster admin.
Added: 2026-12-06T19:54:51-06:00
- [=] oc adm policy add-cluster-role-to-user cluster-admin admin

### Type the command that removes the kubeadmin user.
Added: 2026-12-06T19:54:51-06:00
- [=] oc delete secret kubeadmin -n kube-system
- [=] oc delete secret -n kube-system kubeadmin
- [=] oc -n kube-system delete secret kubeadmin

### Which command gives group `devs` the `edit` role in `myproj`?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc adm groups add-role devs edit -n myproj`
- [x] `oc adm policy add-role-to-group edit devs -n myproj`
- [ ] `oc adm policy add-cluster-role-to-group edit devs`
- [ ] `oc create rolebinding devs --role=edit`

`add-cluster-role-to-group edit devs` would grant `edit` in every namespace.

### Type the command that stops all OAuth users from creating projects.
Added: 2026-12-06T19:54:51-06:00
- [=] oc adm policy remove-cluster-role-from-group self-provisioner system:authenticated:oauth

## Network Security

### Which command creates an edge route with your own certificate that redirects HTTP to HTTPS?
Added: 2026-12-06T19:54:51-06:00
- [x] `oc create route edge web-https --service=web --cert=tls.crt --key=tls.key --insecure-policy=Redirect`
- [ ] `oc expose service web --tls=edge --cert=tls.crt --key=tls.key`
- [ ] `oc create route passthrough web-https --service=web --cert=tls.crt --key=tls.key`
- [ ] `oc create route edge web-https --service=web --dest-ca-cert=tls.crt --insecure-policy=None`

### Which route type needs `--dest-ca-cert` so the router can trust the pod's certificate?
Added: 2026-12-06T19:54:51-06:00
- [ ] edge
- [ ] passthrough
- [x] reencrypt
- [ ] insecure

### Type the command that makes the service CA create secret `web-tls` for service `web`.
Added: 2026-12-06T19:54:51-06:00
- [=] oc annotate service web service.beta.openshift.io/serving-cert-secret-name=web-tls
- [=] oc annotate svc web service.beta.openshift.io/serving-cert-secret-name=web-tls
- [=] oc annotate service/web service.beta.openshift.io/serving-cert-secret-name=web-tls
- [=] oc annotate svc/web service.beta.openshift.io/serving-cert-secret-name=web-tls

### In a NetworkPolicy, what does `podSelector: {}` select?
Added: 2026-12-06T19:54:51-06:00
- [ ] No pods
- [x] Every pod in the policy's namespace
- [ ] Every pod in the cluster
- [ ] Only pods without labels

With `policyTypes: [Ingress]` and no `ingress` rules, it denies all incoming traffic to every pod in the namespace.

### Type the command that adds label `team=a` to namespace `myproj`.
Added: 2026-12-06T19:54:51-06:00
- [=] oc label namespace myproj team=a
- [=] oc label ns myproj team=a
- [=] oc label namespace/myproj team=a

## Non-HTTP Services

### Type the command that exposes deployment `db` as a LoadBalancer service `db-lb` on port 3306.
Added: 2026-12-06T19:54:51-06:00
- [=] oc expose deployment db --name=db-lb --type=LoadBalancer --port=3306
- [=] oc expose deployment/db --name=db-lb --type=LoadBalancer --port=3306
- [=] oc expose deploy/db --name=db-lb --type=LoadBalancer --port=3306
- [=] oc expose deployment db --type=LoadBalancer --name=db-lb --port=3306

### Which MetalLB objects do you need for layer 2 mode? (select all)
Added: 2026-12-06T19:54:51-06:00
- [x] `IPAddressPool`
- [x] `L2Advertisement`
- [ ] `BGPPeer`
- [ ] `NetworkAttachmentDefinition`

## Developer Self-Service

### Which command creates a quota allowing at most 10 pods in `myproj`?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc create limitrange myproj-q --max-pods=10 -n myproj`
- [x] `oc create quota myproj-q --hard=pods=10 -n myproj`
- [ ] `oc set quota pods=10 -n myproj`
- [ ] `oc adm policy set-quota pods=10 myproj`

### Which command creates a ClusterResourceQuota for every project labelled `team=a`?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc create quota team-a --selector=team=a --hard=pods=20`
- [x] `oc create clusterresourcequota team-a --project-label-selector=team=a --hard=pods=20`
- [ ] `oc create clusterresourcequota team-a -l team=a --hard=pods=20`
- [ ] `oc adm quota team-a --namespaces=team=a`

### Type the command that prints the default project request template as YAML.
Added: 2026-12-06T19:54:51-06:00
- [=] oc adm create-bootstrap-project-template -o yaml

### In a LimitRange, which key sets the default **limits** for containers?
Added: 2026-12-06T19:54:51-06:00
- [x] `default`
- [ ] `defaultRequest`
- [ ] `max`
- [ ] `defaultLimit`

`defaultRequest` sets default requests.

## Operators

### Type the command that lists the operators available from the catalogs.
Added: 2026-12-06T19:54:51-06:00
- [=] oc get packagemanifests -n openshift-marketplace
- [=] oc get packagemanifest -n openshift-marketplace
- [=] oc get packagemanifests
- [=] oc get packagemanifest

### Which command approves InstallPlan `install-abc` in namespace `ns`?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc adm approve installplan install-abc -n ns`
- [x] `oc patch installplan install-abc -n ns --type merge -p '{"spec":{"approved":true}}'`
- [ ] `oc annotate installplan install-abc approved=true -n ns`
- [ ] `oc set approval installplan/install-abc -n ns`

### In an OperatorGroup, what happens if you leave out `targetNamespaces`?
Added: 2026-12-06T19:54:51-06:00
- [ ] The operator watches no namespaces
- [ ] The OperatorGroup is invalid
- [x] The operator watches all namespaces
- [ ] It defaults to `openshift-operators` only

## Application Security

### Type the command that gives service account `web-sa` (current project) the `anyuid` SCC.
Added: 2026-12-06T19:54:51-06:00
- [=] oc adm policy add-scc-to-user anyuid -z web-sa
- [=] oc adm policy add-scc-to-user anyuid system:serviceaccount:myproj:web-sa

### Type the command that makes deployment `web` run as service account `web-sa`.
Added: 2026-12-06T19:54:51-06:00
- [=] oc set serviceaccount deployment/web web-sa
- [=] oc set sa deployment/web web-sa
- [=] oc set serviceaccount deployment web web-sa
- [=] oc set serviceaccount deploy/web web-sa

### Which command tells you which SCC a deployment needs?
Added: 2026-12-06T19:54:51-06:00
- [ ] `oc get scc -o wide`
- [ ] `oc describe scc restricted-v2`
- [x] `oc get deployment web -o yaml | oc adm policy scc-subject-review -f -`
- [ ] `oc auth can-i use scc --as=web`

### Which command creates a CronJob that runs every 5 minutes?
Added: 2026-12-06T19:54:51-06:00
- [x] `oc create cronjob cleanup --image=ubi9 --schedule='*/5 * * * *' -- /bin/sh -c 'echo cleanup'`
- [ ] `oc create job cleanup --image=ubi9 --every=5m -- echo cleanup`
- [ ] `oc create cronjob cleanup --image=ubi9 --interval=300 -- echo cleanup`
- [ ] `oc run cleanup --image=ubi9 --schedule='5 * * * *'`

`5 * * * *` would run once an hour, at minute 5.

## Handy Output Tricks

### Type the command that prints only the hostname of route `web`.
Added: 2026-12-06T19:54:51-06:00
- [=] oc get route web -o jsonpath='{.spec.host}'
- [=] oc get route web -o jsonpath="{.spec.host}"
- [=] oc get route web -o jsonpath={.spec.host}
- [=] oc get route/web -o jsonpath='{.spec.host}'
- [=] oc get route web -o jsonpath='{.spec.host}{"\n"}'

### Which flags produce a Deployment YAML without creating anything?
Added: 2026-12-06T19:54:51-06:00
- [ ] `--validate -o yaml`
- [x] `--dry-run=client -o yaml`
- [ ] `--export -o yaml`
- [ ] `--preview yaml`
