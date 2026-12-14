# P2 - Monolithic smart-hotel application

Student: Hugo Mera Tato  
GitHub username: hugo-mera

## Goal

Build a small smart-hotel web application with a Node.js and Express backend, a plain browser frontend, a JSON API, and JSON-file persistence.

## Required API

- `GET /api/rooms`
- `POST /api/rooms`
- `GET /api/rooms/:roomId`
- `DELETE /api/rooms/:roomId`
- `GET /api/devices`
- `POST /api/devices`
- `GET /api/devices/:deviceId`
- `DELETE /api/devices/:deviceId`
- `GET /api/devices/:deviceId/readings`
- `POST /api/devices/:deviceId/readings`
- `GET /api/alarms`
- `POST /api/alarms/:alarmId/ack`

## Required frontend actions

- List and create rooms.
- Delete rooms.
- List and create devices assigned to rooms.
- Submit telemetry readings.
- List alarms.
- Acknowledge alarms.

## Run

```bash
npm install
npm start
```

Document the port, alarm thresholds, endpoints, and assumptions here.

## Port

3000

## Alarm thresholds

- Temperature readings above 30 generate an alarm.
- Humidity readings above 70 generate an alarm.
- Alarm generation runs when a reading is submitted. The device type or label must identify a temperature or humidity sensor.

## Assumptions

### Rooms
- Rooms must have a numeric ID and a non-empty type. IDs follow the convention that room 1XX must be on floor 1, 2XX on floor 2, etc.
- Deleting the room deletes also the devices asociated with it.
- Rooms and devices are showing in order, with the room id being the PK.

### Devices
- Devices must have a non-empty label and be asociated with an existent room.
- Deleting a device deletes also the readings and alarms asociated with it.
- The only suported device types are: temperature and humidity. The input is case insesntive and is stored in lower case; any other type will not work.

### Readings and alarms
- Readings must be asociated with an existent device.
- Most recent alarms are showed first in the table.
- Datestamp is stored as ISO in the JSON, but is made readable for the front end.