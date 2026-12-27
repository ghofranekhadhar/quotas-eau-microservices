# Quotas d'eau régionaux

Application web en architecture microservices qui répartit l'eau des réservoirs entre les régions, sans dépasser le volume disponible.

- **Sujet :** 7, Quotas d'eau régionaux
- **Filière :** Génie Logiciel (2GL), ITBS
- **Contrat de personnalisation :** *à compléter*

## Architecture

```mermaid
flowchart LR
    UI[Angular] -->|1. HTTP| GW[API Gateway]
    GW -->|2. REST| RES[Service Réservoirs]
    GW -->|2. REST| DIS[Service Distribution]
    DIS -->|3. OpenFeign| RES
    RES -->|4. Événement| MQ[(RabbitMQ)]
    MQ -->|5. Consommation| DIS
    RES --> DB1[(Base reservoirs)]
    DIS --> DB2[(Base distribution)]

    CFG[Config Server] -.-> GIT[(Dépôt Git config)]
    EUR[Eureka]

    classDef front fill:#e3f2fd,stroke:#1565c0,color:#000
    classDef metier fill:#e8f5e9,stroke:#2e7d32,color:#000
    classDef socle fill:#fff3e0,stroke:#ef6c00,color:#000
    classDef data fill:#f3e5f5,stroke:#6a1b9a,color:#000
    class UI front
    class RES,DIS metier
    class GW,CFG,EUR socle
    class DB1,DB2,MQ,GIT data
```

Tous les services lisent leur configuration depuis le Config Server. La Gateway et les services métier s'enregistrent dans Eureka. L'approche retenue est « Config Server d'abord ».

| Composant | Rôle | Port |
|---|---|---|
| ms-config | Configuration centralisée | 9999 |
| eureka | Découverte des services | 9095 |
| gateway | Point d'entrée, filtre de journalisation | 9093 |
| reservoir-service | Réservoirs et mesures de niveau | 9090 |
| distribution-service | Régions, plans, restrictions | 9091 |
| frontend | Interface Angular | 4200 |

Chaque service métier a sa propre base de données, sur un même serveur MySQL.

## Technologies

Java 17, Spring Boot 4.1.2, Spring Cloud 2025.1.4, OpenFeign, Resilience4j 2.4.0, RabbitMQ, MySQL 8.4, Angular 21, Docker, Kubernetes.

## Règles métier

- La somme des volumes attribués sur un réservoir ne dépasse pas son niveau actuel.
- Niveau inférieur ou égal à 20 % de la capacité : aucune nouvelle allocation.
- Niveau inférieur à 40 % : seules les régions de priorité 1 sont servies.
- Réponses : `404` réservoir inexistant, `409` allocation refusée, `503` service Réservoirs indisponible.

## API (via la Gateway)

| Chemin | Contenu |
|---|---|
| `/reservoir/api/reservoirs` | Réservoirs |
| `/reservoir/api/reservoirs/{id}/mesures` | Mesures de niveau |
| `/distribution/api/regions` | Régions |
| `/distribution/api/plans` | Plans de distribution |
| `/distribution/api/restrictions` | Restrictions |

## Flux synchrone

Avant de créer ou de modifier un plan, Distribution interroge Réservoirs avec OpenFeign, via Eureka.

| Protection | Réglage |
|---|---|
| Timeout | 2 s (connexion et lecture) |
| Retry | 3 tentatives, 500 ms d'attente |
| Circuit breaker | fenêtre de 5 appels, seuil 50 %, ouvert 10 s |
| Fallback | refus avec `503` |

## Flux asynchrone

Réservoirs publie un événement quand le niveau change. Distribution crée ou lève une restriction.

| Élément | Nom |
|---|---|
| Exchange | `reservoir.exchange` |
| Routing key | `reservoir.niveau.varie` |
| Queue | `distribution.niveau.queue` |
| Dead-letter exchange | `reservoir.dlx` |
| Dead-letter queue | `distribution.niveau.dlq` |

Événement `NiveauReservoirVarie`, version 1 :

```json
{
  "eventId": "11111111-1111-1111-1111-111111111111",
  "version": 1,
  "reservoirId": 1,
  "ancienNiveau": 600,
  "nouveauNiveau": 150,
  "capacite": 1000,
  "dateEvenement": "2027-01-12T10:00:00"
}
```

Le consommateur enregistre chaque `eventId` pour ignorer les doublons. Une version inconnue part dans la DLQ.

## Prérequis

- Docker Desktop (avec Kubernetes pour la seconde méthode)
- Un token GitHub en lecture sur le dépôt privé de configuration, fourni dans la variable `GIT_TOKEN`. Il ne doit jamais être écrit dans un fichier du projet.

## Exécution avec Docker

```powershell
$env:GIT_TOKEN = Read-Host "Token"
docker compose -f deploy/docker-compose.yml up -d --build
```

Application : http://localhost:4200. Console RabbitMQ : http://localhost:15672.

## Exécution avec Kubernetes (local)

```powershell
$env:GIT_TOKEN = Read-Host "Token"
kubectl create secret generic git-token --from-literal=GIT_TOKEN=$env:GIT_TOKEN
kubectl apply -f deploy/k8s
kubectl get pods
kubectl port-forward service/frontend 4200:80
```

Le HPA nécessite `metrics-server` :

```powershell
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
'[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]' | Set-Content "$env:TEMP\patch.json" -Encoding ascii
kubectl patch deployment metrics-server -n kube-system --type=json --patch-file "$env:TEMP\patch.json"
```

L'option `--kubelet-insecure-tls` est réservée au test local.

## Mise à l'échelle (HPA)

`reservoir-service` passe de 1 à 3 copies au-delà de 70 % de CPU. Test réalisé : charge à 275 %, montée à 3 copies.

```powershell
kubectl run charge --image=busybox --restart=Never -- /bin/sh -c "while true; do wget -q -O- http://reservoir-service:9090/api/reservoirs >/dev/null; done"
kubectl get hpa
kubectl delete pod charge
```

Le verrou qui protège les quotas est local à une instance de Distribution. Ce service reste donc en une seule copie.

## Scénario de résilience

Réservoirs injoignable : Distribution refuse toute nouvelle allocation et conserve les plans existants.

1. Créer un réservoir, une région et un plan.
2. Arrêter Réservoirs : `docker compose -f deploy/docker-compose.yml stop reservoir-service`
3. Créer un autre plan : réponse `503`.
4. Consulter les plans : les plans existants sont toujours là.
5. Redémarrer : `docker compose -f deploy/docker-compose.yml start reservoir-service`

## Déploiement cloud

*À compléter.*