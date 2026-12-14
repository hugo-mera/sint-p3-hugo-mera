const page = document.body.dataset.page;
const message = document.getElementById('message');

// Refreshing the page runs the listing request again.
document.getElementById('refresh').addEventListener('click', () => {
  window.location.reload();
});

if (page === 'rooms') {
  const roomList = document.getElementById('rooms-list');

  try {
    const response = await fetch('/api/rooms');
    const rooms = await response.json();
    if (!response.ok) throw new Error(rooms.error || 'Could not load rooms.');

    roomList.textContent = '';
    const sortedRooms = [...rooms].sort((a, b) =>
      String(a.id).localeCompare(String(b.id), undefined, { numeric: true }),
    );
    for (const room of sortedRooms) {
      const row = document.createElement('tr');
      for (const value of [room.id, room.floor, room.type]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      }

      const options = document.createElement('td');
      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'delete-button';
      deleteButton.setAttribute('aria-label', `Delete room ${room.id}`);
      const deleteIcon = document.createElement('img');
      deleteIcon.src = '/pictures/delete-icon.svg';
      deleteIcon.alt = '';
      deleteIcon.className = 'delete-icon';
      deleteButton.append(deleteIcon);
      deleteButton.addEventListener('click', async () => {
        if (!window.confirm(`Delete room ${room.id}?`)) return;

        deleteButton.disabled = true;
        message.hidden = true;

        try {
          const response = await fetch(`/api/rooms/${encodeURIComponent(room.id)}`, {
            method: 'DELETE',
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Could not delete room.');
          }

          row.remove();
          if (roomList.children.length === 0) {
            roomList.innerHTML = '<tr><td colspan="4">No rooms yet.</td></tr>';
          }
        } catch (error) {
          message.textContent = error.message;
          message.className = 'error';
          message.hidden = false;
          deleteButton.disabled = false;
        }
      });
      options.append(deleteButton);
      row.append(options);
      roomList.append(row);
    }
    if (rooms.length === 0) roomList.innerHTML = '<tr><td colspan="4">No rooms yet.</td></tr>';
  } catch (error) {
    roomList.innerHTML = '<tr><td colspan="4">Could not load rooms.</td></tr>';
    message.textContent = error.message;
    message.className = 'error';
    message.hidden = false;
  }

  const roomForm = document.getElementById('room-form');
  roomForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = roomForm.querySelector('button');
    button.disabled = true;

    try {
      const id = document.getElementById('room-id').value.trim();
      const floor = Number(document.getElementById('room-floor').value);
      const type = document.getElementById('room-type').value.trim();
      if (!id || !type) throw new Error('Please complete all fields.');
      if (!Number.isSafeInteger(floor)) throw new Error('Floor must be a whole number.');

      const response = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, floor, type }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Could not create room.');
      }
      // Reload to show the list saved by the server.
      window.location.reload();
    } catch (error) {
      message.textContent = error.message;
      message.className = 'error';
      message.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
}


if (page === 'devices') {
  const deviceList = document.getElementById('devices-list');

  try {
    const response = await fetch('/api/devices');
    const devices = await response.json();
    if (!response.ok) throw new Error(devices.error || 'Could not load devices.');

    deviceList.textContent = '';
    const sortedDevices = [...devices].sort((a, b) =>
      String(a.roomId).localeCompare(String(b.roomId), undefined, { numeric: true }) ||
      String(a.id).localeCompare(String(b.id), undefined, { numeric: true }),
    );
    for (const device of sortedDevices) {
      const row = document.createElement('tr');
      for (const value of [device.id, device.roomId, device.type, device.label]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      }

      // CREATING THE DELETE BUTTON AND ITS CLICK LISTENER

      const options = document.createElement('td');
      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'delete-button';
      deleteButton.setAttribute('aria-label', `Delete device ${device.id}`);
      const deleteIcon = document.createElement('img');
      deleteIcon.src = '/pictures/delete-icon.svg';
      deleteIcon.alt = '';
      deleteIcon.className = 'delete-icon';
      deleteButton.append(deleteIcon);


      deleteButton.addEventListener('click', async () => {
        if (!window.confirm(`Delete device ${device.id}?`)) return;

        deleteButton.disabled = true;
        message.hidden = true;

        try {
          const response = await fetch(`/api/devices/${encodeURIComponent(device.id)}`, {
            method: 'DELETE',
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Could not delete device.');
          }

          row.remove();
          if (deviceList.children.length === 0) {
            deviceList.innerHTML = '<tr><td colspan="5">No devices yet.</td></tr>';
          }
        } catch (error) {
          message.textContent = error.message;
          message.className = 'error';
          message.hidden = false;
          deleteButton.disabled = false;
        }
      });



      options.append(deleteButton);
      row.append(options);
      deviceList.append(row);


    
    }
    if (devices.length === 0) deviceList.innerHTML = '<tr><td colspan="5">No devices yet.</td></tr>';
  } catch (error) {
    deviceList.innerHTML = '<tr><td colspan="5">Could not load devices.</td></tr>';
    message.textContent = error.message;
    message.className = 'error';
    message.hidden = false;
  }

  const deviceForm = document.getElementById('device-form');
  deviceForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = deviceForm.querySelector('button');
    button.disabled = true;

    try {
      const id = document.getElementById('device-id').value.trim();
      const roomId = document.getElementById('device-roomId').value.trim();
      const type = document.getElementById('device-type').value.trim();
      const label = document.getElementById('device-label').value.trim();
      if (!id || !roomId || !type || !label) throw new Error('Please complete all fields.');

      const response = await fetch('/api/devices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, roomId, type, label }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Could not create device.');
      }
      // Reload to show the list saved by the server.
      window.location.reload();
    } catch (error) {
      message.textContent = error.message;
      message.className = 'error';
      message.hidden = false;
    } finally {
      button.disabled = false;
    }
  });

  const telemetryForm = document.getElementById('telemetry-form');
  telemetryForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = telemetryForm.querySelector('button');
    button.disabled = true;
    message.hidden = true;

    try {
      const deviceId = document.getElementById('reading-device-id').value.trim();
      const measurementInput = document.getElementById('measurement-value').value;
      if (!deviceId || measurementInput.trim() === '') throw new Error('Please complete all fields.');

      const measurement = Number(measurementInput);
      if (!Number.isFinite(measurement)) throw new Error('Measurement must be a number.');

      const response = await fetch(`/api/devices/${encodeURIComponent(deviceId)}/readings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: measurement, measurement }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save the reading.');

      message.textContent = `Reading saved at ${result.timestamp}.`;
      message.className = 'success';
      message.hidden = false;
      telemetryForm.reset();
    } catch (error) {
      message.textContent = error.message;
      message.className = 'error';
      message.hidden = false;
    } finally {
      button.disabled = false;
    }
  });

}

if (page === 'alarms') {
  const alarmsList = document.getElementById('alarms-list');

  try {
    const response = await fetch('/api/alarms');
    const alarms = await response.json();
    if (!response.ok) throw new Error(alarms.error || 'Could not load alarms.');

    alarmsList.textContent = '';
    const sortedAlarms = [...alarms].sort((a, b) => {
      const timeA = Date.parse(a.timestamp);
      const timeB = Date.parse(b.timestamp);
      if (Number.isNaN(timeA)) return Number.isNaN(timeB) ? 0 : 1;
      if (Number.isNaN(timeB)) return -1;
      return timeB - timeA;
    });
    for (const alarm of sortedAlarms) {
      const row = document.createElement('tr');
      row.classList.toggle('alarm-unacknowledged', !alarm.acknowledged);
      const timestamp = new Date(alarm.timestamp);
      const formattedTimestamp = Number.isNaN(timestamp.getTime())
        ? alarm.timestamp
        : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp);
      const values = [alarm.id, alarm.deviceId, alarm.type, alarm.message, formattedTimestamp];
      for (const value of values) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      }

      const acknowledgedCell = document.createElement('td');
      acknowledgedCell.textContent = alarm.acknowledged;
      row.append(acknowledgedCell);

      const ackButton = document.createElement('button');
      ackButton.type = 'button';
      ackButton.className = 'ack-button';
      ackButton.disabled = alarm.acknowledged;
      ackButton.setAttribute(
        'aria-label',
        `${alarm.acknowledged ? 'Acknowledged' : 'Acknowledge'} alarm ${alarm.id}`,
      );
      const ackIcon = document.createElement('img');
      ackIcon.src = '/pictures/ack-icon.svg';
      ackIcon.alt = '';
      ackIcon.className = 'ack-icon';
      ackButton.append(ackIcon);
      ackButton.addEventListener('click', async () => {
        ackButton.disabled = true;
        message.hidden = true;

        try {
          const response = await fetch(`/api/alarms/${encodeURIComponent(alarm.id)}/ack`, {
            method: 'POST',
          });
          const updatedAlarm = await response.json();
          if (!response.ok) throw new Error(updatedAlarm.error || 'Could not acknowledge alarm.');

          alarm.acknowledged = updatedAlarm.acknowledged;
          acknowledgedCell.textContent = alarm.acknowledged;
          row.classList.toggle('alarm-unacknowledged', !alarm.acknowledged);
          ackButton.setAttribute('aria-label', `Acknowledged alarm ${alarm.id}`);
        } catch (error) {
          message.textContent = error.message;
          message.className = 'error';
          message.hidden = false;
          ackButton.disabled = false;
        }
      });
      const optionsCell = document.createElement('td');
      optionsCell.append(ackButton);
      row.append(optionsCell);
      alarmsList.append(row);
    }
    if (alarms.length === 0) alarmsList.innerHTML = '<tr><td colspan="7">No alarms yet.</td></tr>';
  } catch (error) {
    alarmsList.innerHTML = '<tr><td colspan="7">Could not load alarms.</td></tr>';
    message.textContent = error.message;
    message.className = 'error';
    message.hidden = false;
  }

}