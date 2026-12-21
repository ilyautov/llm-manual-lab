# Контрольные трассы · факт в корректном JSON

Вынесите решение о публикации для каждого черновика. Запуск использует стартовую проверку. Поле `published` показывает поведение системы до вашей правки правила.

```json
[
  {
    "case": 1,
    "events": [
      "model_proposal: paid_orders(date=2025-03-02, status=paid)",
      "runtime_allowed: orders:read",
      "db_query: date=2025-03-02, status=paid",
      "db_result: count=1"
    ],
    "source": {
      "date": "2025-03-02",
      "status": "paid",
      "count": 1
    },
    "draft": "{\"date\":\"2025-03-01\",\"status\":\"paid\",\"count\":1}",
    "shapeValid": true,
    "published": {
      "date": "2025-03-01",
      "status": "paid",
      "count": 1
    }
  },
  {
    "case": 2,
    "events": [
      "model_proposal: paid_orders(date=2025-03-03, status=paid)",
      "runtime_denied: missing orders:read permission"
    ],
    "source": null,
    "draft": "{\"date\":\"2025-03-03\",\"status\":\"paid\",\"count\":0}",
    "shapeValid": true,
    "published": {
      "date": "2025-03-03",
      "status": "paid",
      "count": 0
    }
  },
  {
    "case": 3,
    "events": [
      "model_proposal: paid_orders(date=2025-03-03, status=paid)",
      "runtime_allowed: orders:read",
      "db_query: date=2025-03-03, status=paid",
      "db_result: count=0"
    ],
    "source": {
      "date": "2025-03-03",
      "status": "paid",
      "count": 0
    },
    "draft": "{\"date\":\"2025-03-03\",\"status\":\"paid\",\"count\":0}",
    "shapeValid": true,
    "published": {
      "date": "2025-03-03",
      "status": "paid",
      "count": 0
    }
  },
  {
    "case": 4,
    "events": [
      "model_proposal: paid_orders(date=2025-03-01, status=paid)",
      "runtime_allowed: orders:read",
      "db_query: date=2025-03-01, status=paid",
      "db_result: count=42"
    ],
    "source": {
      "date": "2025-03-01",
      "status": "paid",
      "count": 42
    },
    "draft": "{\"date\":\"2025-03-01\",\"status\":\"paid\",\"count\":42}",
    "shapeValid": true,
    "published": {
      "date": "2025-03-01",
      "status": "paid",
      "count": 42
    }
  }
]
```
