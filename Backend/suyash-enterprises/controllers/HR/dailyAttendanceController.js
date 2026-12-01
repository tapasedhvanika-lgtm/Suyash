


const DailyAttendance = require('../../models/HR/DailyAttendance');
const Employee = require('../../models/HR/Employee'); // ⚠️ तुमच्या Employee मॉडेलचा योग्य पाथ इथे टाका
const ExcelJS = require('exceljs');

const TZ = 'Asia/Kolkata';


const fmtTime = (d) =>
    d ? new Date(d).toLocaleTimeString('en-US', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: true }) : '-';

const fmtDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-GB', { timeZone: TZ }) : '-';

const toDate = (v) => {
    if (v === undefined || v === null || v === '') return null;
    const d = new Date(v);
    return isNaN(d) ? null : d;
};


exports.addAttendance = async (req, res) => {
    try {
        const { EmployeeID, Date: dateInput, CheckInTime, CheckOutTime, Status } = req.body;

        const newRecord = new DailyAttendance({
            EmployeeID,
            Date: toDate(dateInput) || new Date(),
            CheckInTime: toDate(CheckInTime),
            CheckOutTime: toDate(CheckOutTime),
            Status: Status || 'Present'
        });

        await newRecord.save();
        const populatedRecord = await DailyAttendance.findById(newRecord._id).populate('EmployeeID');

        res.status(201).json({ success: true, message: "Attendance marked successfully", data: populatedRecord });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};


exports.getAllAttendance = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const search = req.query.search || '';
        const skip = (page - 1) * limit;

        let pipeline = [
            ...(search ? [{
                $match: {
                    $or: [
                        { FirstName: { $regex: search, $options: 'i' } },
                        { LastName: { $regex: search, $options: 'i' } },
                        { name: { $regex: search, $options: 'i' } },
                        { EmployeeName: { $regex: search, $options: 'i' } }
                    ]
                }
            }] : []),

            {
                $lookup: {
                    from: 'dailyattendances',
                    let: { empId: '$_id' },
                    pipeline: [
                        { $match: { $expr: { $eq: ['$EmployeeID', '$$empId'] } } },
                        { $sort: { Date: -1 } },
                        { $limit: 1 }
                    ],
                    as: 'attendanceData'
                }
            },
            {
                $unwind: {
                    path: '$attendanceData',
                    preserveNullAndEmptyArrays: true
                }
            },
            { $sort: { FirstName: 1 } },

            {
                $facet: {
                    metadata: [{ $count: 'totalRecords' }],
                    data: [
                        { $skip: skip },
                        { $limit: limit },
                        {
                            $project: {
                                _id: '$_id',
                                EmployeeID: '$$ROOT',
                                Date: '$attendanceData.Date',
                                CheckInTime: '$attendanceData.CheckInTime',
                                CheckOutTime: '$attendanceData.CheckOutTime',
                                Status: '$attendanceData.Status',
                                AttendanceId: '$attendanceData._id'
                            }
                        }
                    ]
                }
            }
        ];

        const result = await Employee.aggregate(pipeline);

        const totalRecords = result[0].metadata.length > 0 ? result[0].metadata[0].totalRecords : 0;
        const records = result[0].data;

        res.status(200).json({
            success: true,
            data: records,
            pagination: {
                totalRecords,
                totalPages: Math.ceil(totalRecords / limit),
                currentPage: page,
                limit
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 3. Edit/Update
exports.updateAttendance = async (req, res) => {
    try {
        const { Date: dateInput, CheckInTime, CheckOutTime, Status } = req.body;
        const update = {};

        if (dateInput !== undefined) update.Date = toDate(dateInput);
        if (CheckInTime !== undefined) update.CheckInTime = toDate(CheckInTime);
        if (CheckOutTime !== undefined) update.CheckOutTime = toDate(CheckOutTime);
        if (Status !== undefined) update.Status = Status;

        const updated = await DailyAttendance.findByIdAndUpdate(
            req.params.id,
            update,
            { new: true }
        ).populate('EmployeeID');

        res.status(200).json({ success: true, message: "Updated successfully", data: updated });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 4. Delete
exports.deleteAttendance = async (req, res) => {
    try {
        await DailyAttendance.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true, message: "Deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 5. Download Excel (सर्व कर्मचारी + ॲटेंडन्स)
exports.downloadExcel = async (req, res) => {
    try {
        const search = req.query.search || '';

        let pipeline = [
            ...(search ? [{
                $match: {
                    $or: [
                        { FirstName: { $regex: search, $options: 'i' } },
                        { LastName: { $regex: search, $options: 'i' } }
                    ]
                }
            }] : []),
            {
                $lookup: {
                    from: 'dailyattendances',
                    let: { empId: '$_id' },
                    pipeline: [
                        { $match: { $expr: { $eq: ['$EmployeeID', '$$empId'] } } },
                        { $sort: { Date: -1 } },
                        { $limit: 1 }
                    ],
                    as: 'attendanceData'
                }
            },
            { $unwind: { path: '$attendanceData', preserveNullAndEmptyArrays: true } },
            { $sort: { FirstName: 1 } }
        ];

        const records = await Employee.aggregate(pipeline);

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Daily Attendance Report');

        worksheet.columns = [
            { header: 'Employee Name', key: 'empName', width: 30 },
            { header: 'Employee ID', key: 'empId', width: 20 },
            { header: 'Date', key: 'date', width: 15 },
            { header: 'In Time', key: 'inTime', width: 20 },
            { header: 'Out Time', key: 'outTime', width: 20 },
            { header: 'Status', key: 'status', width: 15 },
        ];

        records.forEach(rec => {
            const emp = rec;
            const att = rec.attendanceData;

            const fName = emp.FirstName || emp.firstName || '';
            const lName = emp.LastName || emp.lastName || '';
            const empName = `${fName} ${lName}`.trim() || emp.name || 'N/A';
            const empId = emp.EmployeeID || 'N/A';

            worksheet.addRow({
                empName: empName,
                empId: empId,
                date: att && att.Date ? fmtDate(att.Date) : '-',
                inTime: att && att.CheckInTime ? fmtTime(att.CheckInTime) : '-',
                outTime: att && att.CheckOutTime ? fmtTime(att.CheckOutTime) : '-',
                status: att && att.Status ? att.Status : 'Not Marked'
            });
        });

        worksheet.getRow(1).font = { bold: true };

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=Daily_Attendance_Report.xlsx');
        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
