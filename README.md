# Despliegue de Aplicación Web CRUD en Kubernetes

Aplicación web con interfaz gráfica desarrollada en **Node.js (Express)** y conectada a una base de datos **PostgreSQL**, desplegada en un clúster de **Kubernetes** con alta disponibilidad, persistencia de datos y autoescalado basado en consumo de memoria RAM.

## Integrantes
* Mateo Cano Rendon
* Andrés Gómez Sepúlveda

---

## Arquitectura del Sistema

1. **Capa de Aplicación (`Deployment`):**
   * **Imagen Docker:** `andressepu18/k8s-crud-app:v1`
   * **Réplicas:** Mínimo `2`, máximo `5`.
   * **Exposición (`Service`):** Tipo `LoadBalancer` escuchando en el puerto `80` y redirigiendo al puerto `8000` de los contenedores.
   * **Autoescalado (`HPA`):** Configurado con métrica de **memoria** (`memory`) con umbral objetivo del `70%` sobre los `128Mi` solicitados por pod.

2. **Capa de Datos (`StatefulSet`):**
   * **Motor:** PostgreSQL 15 (`postgres:15-alpine`).
   * **Réplicas:** `1` réplica con identidad de red estable (`postgres-statefulset-0`).
   * **Persistencia:** `PersistentVolumeClaim` (`1Gi`) montado en `/var/lib/postgresql/data` mediante `volumeClaimTemplates`.
   * **Conectividad e Ingress:** `Service` interno (`postgres-service`) en el puerto `5432` y recurso `Ingress` (`db-ingress`).

---

## Estructura del Repositorio

```text
├── app/
│   ├── Dockerfile        # Definición de la imagen de la aplicación Node.js
│   ├── package.json      # Dependencias del proyecto (express, pg)
│   └── server.js         # Servidor web, operaciones CRUD y rutas de prueba de memoria
└── k8s/
    ├── deployment-app.yaml   # Deployment, Service LoadBalancer y HPA (memoria)
    └── statefulset-db.yaml   # StatefulSet, PVC, Service e Ingress de PostgreSQL
