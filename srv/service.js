const cds = require('@sap/cds')

class EmployeeService extends cds.ApplicationService {
  async init() {

    const { Employee_Master, Employee_Qualifications, Employee_Status } = this.entities

    // Validation for Employee Status Table
    this.before(['CREATE', 'UPDATE'], Employee_Status, async (req) => {
      const validValues = [{ "STATUS_ID": "1", "STATUS_NAME": "Active" },
      { "STATUS_ID": "2", "STATUS_NAME": "On_Notice" },
      { "STATUS_ID": "3", "STATUS_NAME": "Inactive" }]
      const { STATUS_ID, STATUS_NAME } = req.data
      const valid = validValues.find((v) => v.STATUS_ID === STATUS_ID && v.STATUS_NAME === STATUS_NAME);
      if (!valid) {
        req.error(400, 'Invalid combination for STATUS_ID & STATUS_NAME')
      }
    });

    // Handler for uploadData action
    this.on('uploadData', async (req) => {

      console.log(req.data.csv);

      const csvData = req.data.csv;
      const uploadLogs = [];

      const rows = csvData.split('\n');
      const headers = rows[0].split(',').map(h => h.trim()); // Set row 1 as header

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i].trim();
        if (!row) {
          continue
        };

        const values = row.split(',').map(v => v.trim());
        const record = Object.fromEntries(headers.map((h, index) => [h, values[index]]));// Convert a row into a record objec
        const log = { EMPLOYEE_ID: record.EMPLOYEE_ID };

        // This function fixes the date format from excel (mm/dd/yy) to supported format (yyyy-mm-dd)
        function dateFormatFix(str) {
          let [month, day, year] = str.split('/');
          if (year <= '25') {
            year = '20' + year; //assuming year is after 2000s
          }
          else {
            year = '19' + year; //else year is in 1900s
          }

          return new Date(`${year}-${month}-${day}`);
        }
        record.DATE_OF_BIRTH = dateFormatFix(record.DATE_OF_BIRTH)// Date fix for Date of Birth
        record.STATUS_CHANGED_DATE = dateFormatFix(record.STATUS_CHANGED_DATE)// Date fix for Status Changed Date
        record.EMPLOYEE_STATUS_ID = String(record.EMPLOYEE_STATUS_ID); // Convert Status ID to string

        // Validation for Status ID
        if (!['1', '2', '3'].includes(record.EMPLOYEE_STATUS_ID)) {
          log.logged = 'No';
          log.error = 'Invalid Status ID (Allowed values are 1,2,3)';
          uploadLogs.push(log);
          continue;
        }
        // Validation for Employee ID
        if (!record.EMPLOYEE_ID) {
          log.logged = 'No';
          log.error = 'Employee ID cannot be empty';
          uploadLogs.push(log);
          continue;
        }
        // Validation for Degree field
        if (!record.DEGREE || record.DEGREE.trim() === '') {
          log.logged = 'No';
          log.error = 'Degree cannot be empty';
          uploadLogs.push(log);
          continue;
        }
        // Update Status Changed Date if Status is altered
        let existing = await SELECT.one.from(Employee_Master).where({ EMPLOYEE_ID: record.EMPLOYEE_ID })
        if (existing) {
          if (record.EMPLOYEE_STATUS_ID != existing.EMPLOYEE_STATUS_ID_STATUS_ID) {
            const now = new Date()
            record.STATUS_CHANGED_DATE = new Date(now.getFullYear(), now.getMonth(), now.getDate())

          }
          else {
            record.STATUS_CHANGED_DATE = existing.STATUS_CHANGED_DATE
          }
        }


        try {
          // Update / Insert data into Employee Master table
          await UPSERT.into(Employee_Master).entries({
            EMPLOYEE_ID: record.EMPLOYEE_ID,
            FIRST_NAME: record.FIRST_NAME,
            LAST_NAME: record.LAST_NAME,
            EMAIL: record.EMAIL,
            DATE_OF_BIRTH: new Date(record.DATE_OF_BIRTH),
            EMPLOYEE_STATUS_ID: { STATUS_ID: record.EMPLOYEE_STATUS_ID },
            STATUS_CHANGED_DATE: new Date(record.STATUS_CHANGED_DATE)
          });
          let existing = await SELECT.one.from(Employee_Qualifications).where({ EMPLOYEE_ID: record.EMPLOYEE_ID });

          const qualificationData = {
            EMPLOYEE_ID: { EMPLOYEE_ID: record.EMPLOYEE_ID },
            DEGREE: record.DEGREE,
            UNIVERSITY: record.UNIVERSITY,
            GRADUATION_YEAR: record.GRADUATION_YEAR,
            QUALIFICATION_ID: existing?.QUALIFICATION_ID || cds.utils.uuid()
          };

          // Update / Insert data into Employee Qualifications table
          await UPSERT.into(Employee_Qualifications).entries(qualificationData);

          log.logged = 'Yes';
          log.error = 'No Error';
        } catch (err) {
          log.logged = 'No';
          log.error = err.message;
        }

        uploadLogs.push(log);
      }

      return uploadLogs;

    });
    // Handler for deleteOldRecords action
    this.on('deleteOldRecords', async (req) => {
      const deleteLogs = [];
      const dateWeekAgo = new Date();

      dateWeekAgo.setDate(dateWeekAgo.getDate() - 7);// Fetch date for a week ago
      const oldEmployees = await SELECT.from(Employee_Master).columns('EMPLOYEE_ID', 'STATUS_CHANGED_DATE').where({ STATUS_CHANGED_DATE: { '<': dateWeekAgo }, EMPLOYEE_STATUS_ID_STATUS_ID: '3' });
      console.log(oldEmployees)
      if (oldEmployees.length > 0) {
        for (let i = 0; i < oldEmployees.length; i++) {
          let log = { EMPLOYEE_ID: oldEmployees[i].EMPLOYEE_ID, STATUS_CHANGED_DATE: oldEmployees[i].STATUS_CHANGED_DATE }
          try {
            // Remove record from Employee Master table
            await DELETE.from(Employee_Master).where({ EMPLOYEE_ID: oldEmployees[i].EMPLOYEE_ID })
            // Remove record from Employee Qualifications table
            await DELETE.from(Employee_Qualifications).where({ EMPLOYEE_ID: oldEmployees[i].EMPLOYEE_ID })
            log.removed = 'Yes'
            log.error = 'No Error'
          }
          catch (err) {
            log.removed = 'No'
            log.error = err.message;
          }
          deleteLogs.push(log);
        }
      }
      // If no Obsolete reords are found
      else {
        let log = { EMPLOYEE_ID: 'Null', STATUS_CHANGED_DATE: 'Null', removed: 'Null', error: 'No Obsolete Records Found!' }
        deleteLogs.push(log);
      }

      return deleteLogs;
    });
    // Handler for getUserPrivileges
    this.on('getUserPrivileges', async (req) => {
      const privileges = { id: req.user.id }
      privileges.email = req.user.attr?.email || ''
      privileges.roles = req.user.roles || []
      privileges.isAdmin = req.user.is('EmployeeManager.Admin')
      return privileges // return user details like email , ID and roles
    });

    return super.init();
  }
}

module.exports = EmployeeService;
