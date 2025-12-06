import { format } from 'date-fns';

export interface AttendanceRecord {
  id: string;
  student_name: string;
  roll_no: string;
  email: string;
  attendance_date: string;
  time_window: string;
  marked_at: string;
  latitude: number;
  longitude: number;
  distance_meters: number;
  similarity_score: number;
  status: string;
}

export function exportToCSV(data: AttendanceRecord[], filename: string = 'attendance-report') {
  if (data.length === 0) {
    alert('No data to export');
    return;
  }

  const headers = [
    'Student ID',
    'Name',
    'Roll No',
    'Email',
    'Date',
    'Time Window',
    'Timestamp',
    'Latitude',
    'Longitude',
    'Distance (m)',
    'Similarity Score',
    'Status',
  ];

  const rows = data.map((record) => [
    record.id,
    record.student_name,
    record.roll_no,
    record.email,
    record.attendance_date,
    record.time_window,
    record.marked_at,
    record.latitude.toFixed(6),
    record.longitude.toFixed(6),
    record.distance_meters.toFixed(2),
    (record.similarity_score * 100).toFixed(2) + '%',
    record.status,
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}-${format(new Date(), 'yyyy-MM-dd')}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function exportToPDF(data: AttendanceRecord[], filename: string = 'attendance-report') {
  try {
    // Dynamic import of jsPDF to reduce bundle size
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();

  // Title
  doc.setFontSize(18);
  doc.text('Attendance Report', 14, 22);
  doc.setFontSize(10);
  doc.text(`Generated: ${format(new Date(), 'PPpp')}`, 14, 30);

  if (data.length === 0) {
    doc.text('No attendance records found.', 14, 40);
    doc.save(`${filename}-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    return;
  }

  // Table headers
  const headers = ['Name', 'Roll No', 'Date', 'Window', 'Time', 'Distance', 'Score', 'Status'];
  const colWidths = [35, 25, 25, 20, 30, 20, 20, 20];
  let yPos = 40;
  const rowHeight = 8;
  const pageHeight = doc.internal.pageSize.height;
  const margin = 14;

  // Header row
  doc.setFontSize(9);
  doc.setFont(undefined, 'bold');
  let xPos = margin;
  headers.forEach((header, i) => {
    doc.text(header, xPos, yPos);
    xPos += colWidths[i];
  });

  // Data rows
  doc.setFont(undefined, 'normal');
  yPos += rowHeight;
  data.forEach((record, index) => {
    if (yPos > pageHeight - 20) {
      doc.addPage();
      yPos = margin + 10;
      
      // Redraw headers on new page
      doc.setFont(undefined, 'bold');
      xPos = margin;
      headers.forEach((header, i) => {
        doc.text(header, xPos, yPos);
        xPos += colWidths[i];
      });
      doc.setFont(undefined, 'normal');
      yPos += rowHeight;
    }

    const row = [
      record.student_name.substring(0, 20),
      record.roll_no,
      format(new Date(record.attendance_date), 'MM/dd'),
      record.time_window,
      format(new Date(record.marked_at), 'HH:mm'),
      `${record.distance_meters.toFixed(0)}m`,
      `${(record.similarity_score * 100).toFixed(0)}%`,
      record.status,
    ];

    xPos = margin;
    row.forEach((cell, i) => {
      doc.text(String(cell), xPos, yPos);
      xPos += colWidths[i];
    });
    yPos += rowHeight;
  });

  // Footer
  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.text(
      `Page ${i} of ${totalPages}`,
      doc.internal.pageSize.width / 2,
      doc.internal.pageSize.height - 10,
      { align: 'center' }
    );
  }

    doc.save(`${filename}-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  } catch (error) {
    console.error('PDF export error:', error);
    // Fallback: create a simple text file
    const textContent = data.map(record => 
      `${record.student_name}, ${record.roll_no}, ${record.attendance_date}, ${record.time_window}, ${record.status}`
    ).join('\n');
    
    const blob = new Blob([textContent], { type: 'text/plain' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}-${format(new Date(), 'yyyy-MM-dd')}.txt`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    throw new Error('PDF export failed. Text file exported instead. Please install jspdf: npm install jspdf');
  }
}

