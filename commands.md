# Commands to Know & Practice — EX280

Grouped by exam domain. Placeholders: `web`, `db`, `myproj`, `user1`, `devs`. Practice each until you can type it without looking. Tip: `oc <cmd> --help` has examples, and `oc explain <resource>.spec --recursive` beats searching docs during the exam.

## Cluster Access & Inspection

### Log in and check who you are
```bash
oc login -u kubeadmin -p <password> https://api.<cluster>.<domain>:6443
oc whoami
oc whoami --show-console
oc whoami -t                       # current token
oc config get-contexts
```

### Cluster health
```bash
oc get nodes -o wide
oc adm top nodes
oc get clusterversion
oc get clusteroperators            # look for DEGRADED=True
oc describe co authentication
```

### Discover resources and fields
```bash
oc api-resources | grep -i route
oc explain deployment.spec.template.spec.containers.readinessProbe
oc explain route.spec.tls --recursive
```

### Troubleshoot pods
```bash
oc get pods -o wide
oc describe pod <pod>
oc logs <pod> [-c container] [--previous] [-f]
oc get events --sort-by=.metadata.creationTimestamp
oc rsh <pod>
oc exec <pod> -- env
oc debug deployment/web            # copy of pod with a shell
oc port-forward <pod> 8080:8080
```

### Node debugging and data collection
```bash
oc debug node/<node>
chroot /host
systemctl status kubelet crio
oc adm must-gather
oc adm inspect ns/myproj
```

## Deploying Applications

### Projects
```bash
oc new-project myproj --display-name="My Project"
oc project myproj
oc get projects
oc delete project myproj
```

### Create and expose an app
```bash
oc new-app --name=web --image=registry.access.redhat.com/ubi9/httpd-24
oc create deployment web --image=<image> --replicas=2
oc expose deployment web --port=8080
oc expose service web --hostname=web.apps.<cluster>.<domain>
oc get route web
curl http://$(oc get route web -o jsonpath='{.spec.host}')
```

### Templates
```bash
oc get templates -n openshift
oc process --parameters mysql-persistent -n openshift
oc process mysql-persistent -n openshift -p MYSQL_USER=app -p MYSQL_PASSWORD=pw | oc apply -f -
oc new-app --template=mysql-persistent -p MYSQL_USER=app
```

### Helm
```bash
helm repo add myrepo https://example.com/charts
helm search repo myrepo
helm show values myrepo/app > values.yaml
helm install app myrepo/app -f values.yaml
helm list
helm upgrade app myrepo/app --set image.tag=2.0
helm history app
helm rollback app 1
helm uninstall app
```

### Kustomize
```bash
oc kustomize overlays/prod           # render only
oc apply -k overlays/prod
oc delete -k overlays/prod
```

### Scale, env, labels, cleanup
```bash
oc scale deployment/web --replicas=3
oc set env deployment/web APP_MODE=prod
oc set env deployment/web --from=configmap/web-cfg
oc set env deployment/web --list
oc label deployment web tier=frontend
oc delete all -l app=web
```

## Storage

### Storage classes and PVCs
```bash
oc get storageclass
oc get pvc,pv
oc patch storageclass <sc> -p '{"metadata":{"annotations":{"storageclass.kubernetes.io/is-default-class":"true"}}}'
```

### Add a PVC to a deployment
```bash
oc set volumes deployment/db --add --name=db-data \
  --type=pvc --claim-name=db-pvc --claim-size=1Gi \
  --claim-mode=rwo --claim-class=<sc> \
  --mount-path=/var/lib/mysql
oc set volumes deployment/db                # list
oc set volumes deployment/db --remove --name=db-data
```

### ConfigMaps and Secrets
```bash
oc create configmap web-cfg --from-literal=COLOR=blue --from-file=app.conf
oc create secret generic db-cred --from-literal=user=app --from-literal=password=pw
oc create secret tls web-tls --cert=tls.crt --key=tls.key
oc set env deployment/web --from=secret/db-cred --prefix=DB_
oc set volumes deployment/web --add --type=configmap --configmap-name=web-cfg --mount-path=/etc/web
oc set volumes deployment/web --add --type=secret --secret-name=db-cred --mount-path=/etc/creds
oc extract secret/db-cred --to=- 
```

## Application Reliability

### Probes
```bash
oc set probe deployment/web --readiness --get-url=http://:8080/healthz \
  --initial-delay-seconds=5 --timeout-seconds=2 --period-seconds=10
oc set probe deployment/web --liveness --open-tcp=8080
oc set probe deployment/web --startup --get-url=http://:8080/ --failure-threshold=30
oc set probe deployment/web --liveness -- cat /tmp/healthy
oc set probe deployment/web --remove --readiness
```

### Requests and limits
```bash
oc set resources deployment/web --requests=cpu=100m,memory=128Mi --limits=cpu=500m,memory=256Mi
oc adm top pods
oc describe node <node> | grep -A5 "Allocated resources"
```

### Autoscaling
```bash
oc autoscale deployment/web --min=2 --max=10 --cpu-percent=75
oc get hpa
oc describe hpa web
```

## Application Updates

### Image streams
```bash
oc import-image myapp:1.0 --from=quay.io/org/myapp:1.0 --confirm
oc import-image myapp:latest --from=quay.io/org/myapp:latest --confirm --scheduled
oc get is,istag
oc tag myapp:1.0 myapp:prod                  # move a tag
oc set image-lookup myapp
```

### Image change triggers
```bash
oc set triggers deployment/web --from-image=myapp:prod --containers=web
oc set triggers deployment/web               # list
oc set triggers deployment/web --remove-all
```

### Rollouts
```bash
oc set image deployment/web web=quay.io/org/myapp:2.0
oc rollout status deployment/web
oc rollout history deployment/web
oc rollout undo deployment/web [--to-revision=2]
oc rollout restart deployment/web
oc rollout pause deployment/web; oc rollout resume deployment/web
oc patch deployment web -p '{"spec":{"strategy":{"type":"Recreate","rollingUpdate":null}}}'
```

## Authentication & Authorization

### HTPasswd identity provider (from scratch)
```bash
htpasswd -c -B -b /tmp/htpasswd admin redhat
htpasswd -B -b /tmp/htpasswd user1 redhat
oc create secret generic htpass-secret --from-file=htpasswd=/tmp/htpasswd -n openshift-config
oc get oauth cluster -o yaml > oauth.yaml   # add identityProvider (see below)
oc replace -f oauth.yaml
oc get pods -n openshift-authentication -w   # wait for new pods
```

```yaml
spec:
  identityProviders:
  - name: localusers
    mappingMethod: claim
    type: HTPasswd
    htpasswd:
      fileData:
        name: htpass-secret
```

### Add / change / remove htpasswd users
```bash
oc extract secret/htpass-secret -n openshift-config --to=/tmp --confirm
htpasswd -B -b /tmp/htpasswd user2 redhat     # add or change password
htpasswd -D /tmp/htpasswd user1              # delete
oc set data secret/htpass-secret --from-file=htpasswd=/tmp/htpasswd -n openshift-config
oc delete user user1
oc delete identity localusers:user1
oc get users,identities
```

### Cluster admin and kubeadmin removal
```bash
oc adm policy add-cluster-role-to-user cluster-admin admin
oc login -u admin -p redhat                   # verify first!
oc delete secret kubeadmin -n kube-system
```

### Groups and roles
```bash
oc adm groups new devs
oc adm groups add-users devs user1 user2
oc adm groups remove-users devs user2
oc adm policy add-role-to-group edit devs -n myproj
oc adm policy add-role-to-user view user1 -n myproj
oc adm policy remove-role-from-user view user1 -n myproj
oc get rolebindings -n myproj -o wide
oc auth can-i create deployments --as=user1 -n myproj
oc auth can-i --list --as=user1 -n myproj
```

### Restrict project creation
```bash
oc describe clusterrolebinding self-provisioners
oc adm policy remove-cluster-role-from-group self-provisioner system:authenticated:oauth
oc annotate clusterrolebinding self-provisioners rbac.authorization.kubernetes.io/autoupdate=false --overwrite
oc adm policy add-cluster-role-to-group self-provisioner managers
```

## Network Security

### Secure routes
```bash
# self-signed cert for practice
openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
  -keyout tls.key -out tls.crt -subj "/CN=web.apps.<cluster>.<domain>"

oc create route edge web-https --service=web --hostname=web.apps.<cluster>.<domain> \
  --cert=tls.crt --key=tls.key --insecure-policy=Redirect
oc create route passthrough web-pt --service=web --port=8443 --hostname=...
oc create route reencrypt web-re --service=web --dest-ca-cert=ca.crt --hostname=...
curl -kv https://web.apps.<cluster>.<domain>
```

### Service serving certificates
```bash
oc annotate service web service.beta.openshift.io/serving-cert-secret-name=web-tls
oc create configmap ca-bundle
oc annotate configmap ca-bundle service.beta.openshift.io/inject-cabundle=true
```

### Network policies
```bash
oc label namespace myproj team=a
oc get networkpolicy -n myproj
oc apply -f deny-all.yaml
```

```yaml
# deny all ingress in namespace
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: deny-all }
spec:
  podSelector: {}
  policyTypes: [Ingress]
---
# allow from pods labelled app=frontend in namespace "web"
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: allow-frontend }
spec:
  podSelector: { matchLabels: { app: db } }
  ingress:
  - from:
    - namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: web } }
      podSelector: { matchLabels: { app: frontend } }
    ports: [{ port: 3306, protocol: TCP }]
---
# allow the router (routes) in
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: allow-router }
spec:
  podSelector: {}
  ingress:
  - from:
    - namespaceSelector:
        matchLabels: { policy-group.network.openshift.io/ingress: "" }
```

## Non-HTTP Services

### LoadBalancer and NodePort
```bash
oc expose deployment db --name=db-lb --type=LoadBalancer --port=3306
oc expose deployment db --name=db-np --type=NodePort --port=3306
oc get svc db-lb        # EXTERNAL-IP
```

### MetalLB pool
```yaml
apiVersion: metallb.io/v1beta1
kind: IPAddressPool
metadata: { name: pool, namespace: metallb-system }
spec:
  addresses: ["192.168.50.20-192.168.50.40"]
---
apiVersion: metallb.io/v1beta1
kind: L2Advertisement
metadata: { name: l2, namespace: metallb-system }
spec:
  ipAddressPools: [pool]
```

## Developer Self-Service

### Quotas
```bash
oc create quota myproj-q --hard=pods=10,requests.cpu=2,requests.memory=4Gi,limits.memory=8Gi -n myproj
oc describe quota -n myproj
oc create clusterresourcequota team-a --project-label-selector=team=a --hard=pods=20,requests.cpu=4
oc describe clusterresourcequota team-a
```

### LimitRange
```yaml
apiVersion: v1
kind: LimitRange
metadata: { name: defaults }
spec:
  limits:
  - type: Container
    default:        { cpu: 500m, memory: 512Mi }   # limits
    defaultRequest: { cpu: 100m, memory: 128Mi }
    max:            { cpu: "2", memory: 2Gi }
```

### Project template
```bash
oc adm create-bootstrap-project-template -o yaml > template.yaml
# edit: add ResourceQuota / LimitRange / NetworkPolicy objects using ${PROJECT_NAME}
oc create -f template.yaml -n openshift-config
oc edit projects.config.openshift.io cluster
#   spec:
#     projectRequestTemplate:
#       name: project-request
oc get pods -n openshift-apiserver -w      # waits for rollout
```

## Operators

### Find and install an operator
```bash
oc get packagemanifests -n openshift-marketplace | grep -i <name>
oc describe packagemanifest <name> -n openshift-marketplace   # channels
oc get operatorgroup,subscription,installplan,csv -n <ns>
oc patch installplan <ip> -n <ns> --type merge -p '{"spec":{"approved":true}}'
oc get csv -A
```

```yaml
apiVersion: operators.coreos.com/v1
kind: OperatorGroup
metadata: { name: og, namespace: my-operator }
spec:
  targetNamespaces: [my-operator]      # omit for all namespaces
---
apiVersion: operators.coreos.com/v1alpha1
kind: Subscription
metadata: { name: my-operator, namespace: my-operator }
spec:
  channel: stable
  name: <package>
  source: redhat-operators
  sourceNamespace: openshift-marketplace
  installPlanApproval: Manual
```

## Application Security

### SCCs and service accounts
```bash
oc get scc
oc get deployment web -o yaml | oc adm policy scc-subject-review -f -
oc create sa web-sa
oc adm policy add-scc-to-user anyuid -z web-sa
oc set serviceaccount deployment/web web-sa
oc describe pod <pod> | grep scc            # openshift.io/scc annotation
```

### Service account API access
```bash
oc adm policy add-role-to-user edit -z web-sa -n myproj
oc adm policy add-cluster-role-to-user cluster-reader system:serviceaccount:myproj:web-sa
oc create token web-sa
oc auth can-i get pods --as=system:serviceaccount:myproj:web-sa
```

### Jobs and CronJobs
```bash
oc create job once --image=registry.access.redhat.com/ubi9/ubi -- date
oc create cronjob cleanup --image=registry.access.redhat.com/ubi9/ubi \
  --schedule='*/5 * * * *' -- /bin/sh -c 'echo cleanup'
oc set serviceaccount cronjob/cleanup web-sa
oc get cronjob,job,pods
```

## Handy Output Tricks

### jsonpath, custom columns, YAML scaffolding
```bash
oc get pods -o jsonpath='{.items[*].metadata.name}'
oc get route web -o jsonpath='{.spec.host}{"\n"}'
oc get pods -o custom-columns=NAME:.metadata.name,NODE:.spec.nodeName
oc create deployment web --image=nginx --dry-run=client -o yaml > web.yaml
oc get deployment web -o yaml | less
oc get all,pvc,secret,cm -n myproj
```
