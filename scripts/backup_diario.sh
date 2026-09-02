#!/bin/bash

DESTINO="/home/admon/respaldos"
FECHA=$(date +%Y-%m-%d_%H-%M)
ARCHIVO="$DESTINO/carro_paro_$FECHA.sql"

mkdir -p "$DESTINO"

pg_dump -h 127.0.0.1 -U postgres -d carro_paro > "$ARCHIVO"

if [ $? -eq 0 ]; then
  gzip "$ARCHIVO"
  echo "$(date): Respaldo exitoso - $ARCHIVO.gz" >> "$DESTINO/backup.log"
else
  echo "$(date): ERROR al generar el respaldo" >> "$DESTINO/backup.log"
fi

# Elimina respaldos con más de 30 días para no llenar el disco
find "$DESTINO" -name "carro_paro_*.sql.gz" -mtime +30 -delete
