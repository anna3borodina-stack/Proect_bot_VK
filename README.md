# NEWGOLD Bot

Backend для AI-консультанта интернет-магазина NEWGOLD: защищённый HTTP API чата и приём событий Callback API ВКонтакте (сообщения и кнопки).

## Требования

- Node.js 20+
- Ключ OpenAI API
- Для ВК: сообщество с включённым Callback API и токеном сообщества с правом `messages`

## Установка

1. Скопируйте `.env.example` в `.env` и заполните переменные (ключи не коммитьте).
2. Установите зависимости: `npm install`
3. Сборка: `npm run build`
4. Запуск: `npm start`  
   Разработка с автоперезапуском: `npm run dev`

## Переменные окружения

| Переменная | Назначение |
|------------|------------|
| `OPENAI_API_KEY` | Ключ OpenAI |
| `OPENAI_MODEL` | Модель, например `gpt-4o-mini` |
| `BOT_SECRET_KEY` | Секрет для заголовка `Authorization: Bearer …` на `/chat` |
| `MANAGER_EMAIL` | Почта для передачи лидов |
| `ALLOWED_ORIGIN` | Origin для CORS (браузерные клиенты к `/chat`) |
| `VK_*` | См. `.env.example` — для webhook ВК |
| `SMTP_*` | Опционально: отправка письма менеджеру при вызове handoff с API |

Если SMTP не настроен, запросы handoff всё равно принимаются и пишутся в лог (без утечки email в открытом виде).

## API

### `GET /health`

Проверка работы сервера.

### `POST /chat`

Заголовок: `Authorization: Bearer <BOT_SECRET_KEY>`  
`Content-Type: application/json`

**Обычное сообщение:**

```json
{
  "message": "Подскажите про доставку",
  "sessionId": "optional-stable-id",
  "userName": "Анна"
}
```

**Передача менеджеру (email на стороне сервера):**

```json
{
  "handoff": {
    "name": "Анна",
    "email": "anna@example.com",
    "comment": "Хочу помолвочное кольцо, нужна консультация"
  },
  "sessionId": "optional-stable-id"
}
```

### `POST /vk/callback`

URL для Callback API ВКонтакте. При `type: confirmation` возвращается строка подтверждения из `VK_CONFIRMATION_CODE`.  
Рекомендуется задать `VK_CALLBACK_SECRET` и тот же секрет в настройках Callback в ВК.

## ВКонтакте

1. Создайте сервер с HTTPS и укажите URL `https://<ваш-домен>/vk/callback`.
2. Включите типы событий: входящие сообщения, действия с сообщениями (для кнопок), при необходимости — остальное по политике безопасности.
3. Выдайте токен сообщества с доступом к сообщениям и укажите его в `VK_API_TOKEN`.

Клавиатура с сценариями и ссылкой на [newgold.ru](https://newgold.ru/) отправляется вместе с ответами бота.

## Безопасность

- Системный промпт только на сервере (`src/prompts/system-prompt.ts`).
- Ограничение частоты запросов к `/chat`, ограничение размера JSON, `helmet`, CORS по `ALLOWED_ORIGIN`.
- Валидация тела запросов через Zod.
- Минимизация данных в логах (email маскируется при событиях handoff).

История диалога хранится в памяти процесса (для продакшена имеет смысл заменить на Redis или БД).
