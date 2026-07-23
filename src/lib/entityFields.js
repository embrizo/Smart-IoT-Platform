// field config ของ EntityModal สำหรับแต่ละ entity — ระบุที่เดียว ใช้ทั้ง add/edit
// (parent_id ไม่รวมในนี้ — หน้าที่ใช้งานจะเติมให้เองจาก URL params ตอนสร้าง)

export const CUSTOMER_FIELDS = [
  { name: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g. LG, TKM' },
];

export const FACTORY_FIELDS = [
  { name: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g. Rayong Plant' },
  { name: 'location', label: 'Location', type: 'text', placeholder: 'e.g. Rayong, Thailand' },
];

export const LINE_FIELDS = [
  { name: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g. Line 1' },
  { name: 'description', label: 'Description', type: 'text' },
];

export const MACHINE_FIELDS = [
  { name: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g. Air Washer Unit 3' },
  { name: 'type', label: 'Type', type: 'text', placeholder: 'e.g. air_washer, fan, conveyor' },
];

export const SENSOR_FIELDS = [
  { name: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g. Supply Fan K Temperature' },
  { name: 'metric', label: 'Metric', type: 'text', placeholder: 'temperature | vibration | speed' },
  { name: 'unit', label: 'Unit', type: 'text', placeholder: '°C, mm/s, rpm …' },
  { name: 'high_threshold', label: 'High threshold', type: 'number', placeholder: 'e.g. 80' },
  { name: 'low_threshold', label: 'Low threshold', type: 'number', placeholder: 'e.g. 15' },
];
