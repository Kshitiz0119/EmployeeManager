sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/export/Spreadsheet",
    "sap/m/MessageToast"
], function (Controller, Filter, FilterOperator, Spreadsheet, MessageToast) {
    "use strict";



    return Controller.extend("employeemanagerui.controller.EmployeeView", {

        onSearch() {
            const oTable = this.byId("EmployeeTable");
            const oBinding = oTable.getBinding("items");
            const oView = this.getView();
            const aFilters = [];

            function getFieldValue(fieldId) {
                return oView.byId(fieldId).getValue().trim().toLowerCase();
            }

            const aStringFields = [
                { id: "filterEmpId", path: "EMPLOYEE_ID" },
                { id: "filterFirstName", path: "FIRST_NAME" },
                { id: "filterLastName", path: "LAST_NAME" },
                { id: "filterEmail", path: "EMAIL" },
                { id: "filterStatus", path: "EMP_STATUS_NAME" },
                { id: "filterDegree", path: "DEGREE" },
                { id: "filterUniversity", path: "UNIVERSITY" },
                { id: "filterGradYear", path: "GRADUATION_YEAR" },
            ];

            //String fields have Contains operator
            aStringFields.forEach(field => {
                const val = getFieldValue(field.id);
                
                if (val) {
                    if(field.id=="filterStatus" ){
                        aFilters.push(new Filter({
                            path: field.path,
                            operator: FilterOperator.EQ,
                            value1: val,
                            caseSensitive: false
                        })
                        );
                    }
                    else{
                        aFilters.push(new Filter({
                            path: field.path,
                            operator: FilterOperator.Contains,
                            value1: val,
                            caseSensitive: false
                        })
                        );
                    }
                    
                }
            });

            //Date field with seperate  Equality operator
            const sDOB = getFieldValue("filterDOB");
            if (sDOB) {
                aFilters.push(new Filter(
                    "DATE_OF_BIRTH", FilterOperator.EQ, sDOB
                ));
            }

            const sSCD = getFieldValue("filterStatusDate");
            if (sSCD) {
                aFilters.push(new Filter(
                    "STATUS_CHANGED_DATE", FilterOperator.EQ, sSCD
                ));
            }

            oBinding.filter(aFilters, "Application");
        },

        onReset() {
            const v = this.getView();
            [
                "filterEmpId", "filterFirstName", "filterLastName", "filterEmail",
                "filterStatus", "filterDegree", "filterUniversity", "filterGradYear",
                "filterDOB", "filterStatusDate"
            ].forEach(id => v.byId(id).setValue(""));

            this.byId("EmployeeTable").getBinding("items").filter([], "Application");
        },

        onDownloadData() {
            var oTable = this.byId("EmployeeTable");
            var oBinding = oTable.getBinding("items");

            //Push data of every row as an object
            var aData = oBinding.getContexts().map(function (oContext) {
                var oObj = oContext.getObject();

                //Convert Status name to Status ID
                switch (oObj.EMP_STATUS_NAME) {
                    case "Active":
                        oObj.EMP_STATUS_NAME = "1";
                        break;
                    case "On_Notice":
                        oObj.EMP_STATUS_NAME = "2";
                        break;
                    case "Inactive":
                        oObj.EMP_STATUS_NAME = "3";
                        break;
                    default:
                        oObj.EMP_STATUS_NAME = "";
                }
                return oObj;
            });

            var aColumns = [
                { label: "EMPLOYEE_ID", property: "EMPLOYEE_ID" },//property to bind columns to respective fields
                { label: "FIRST_NAME", property: "FIRST_NAME" },
                { label: "LAST_NAME", property: "LAST_NAME" },
                { label: "EMAIL", property: "EMAIL" },
                { label: "DATE_OF_BIRTH", property: "DATE_OF_BIRTH" },
                { label: "EMPLOYEE_STATUS_ID", property: "EMP_STATUS_NAME" },
                { label: "STATUS_CHANGED_DATE", property: "STATUS_CHANGED_DATE" },
                { label: "DEGREE", property: "DEGREE" },
                { label: "UNIVERSITY", property: "UNIVERSITY" },
                { label: "GRADUATION_YEAR", property: "GRADUATION_YEAR" }
            ];
            var oSheet = new Spreadsheet({
                workbook: { columns: aColumns },
                dataSource: aData,
                fileName: "EmployeeDetails.xlsx"
            });

            oSheet.build().finally(function () {
                oSheet.destroy();
            });
        },

        onDownloadTemplate() {
            //Excel file without data for tempate
            const aData = [{ EMPLOYEE_ID: "" }]; //empty array to avoid warning
            var aColumns = [
                { label: "EMPLOYEE_ID", property: "EMPLOYEE_ID" },//property to bind columns to respective fields
                { label: "FIRST_NAME", property: "FIRST_NAME" },
                { label: "LAST_NAME", property: "LAST_NAME" },
                { label: "EMAIL", property: "EMAIL" },
                { label: "DATE_OF_BIRTH", property: "DATE_OF_BIRTH" },
                { label: "EMPLOYEE_STATUS_ID", property: "EMP_STATUS_NAME" },
                { label: "STATUS_CHANGED_DATE", property: "STATUS_CHANGED_DATE" },
                { label: "DEGREE", property: "DEGREE" },
                { label: "UNIVERSITY", property: "UNIVERSITY" },
                { label: "GRADUATION_YEAR", property: "GRADUATION_YEAR" }
            ];
            var oSheet = new Spreadsheet({
                workbook: { columns: aColumns },
                dataSource: aData,
                fileName: "EmployeeTemplate.xlsx"
            });

            oSheet.build().finally(function () {
                oSheet.destroy();
            });
        },

        onUploadData() {
            const oFileUploader = this.byId("fileUploader");
            const oFile = oFileUploader.oFileUpload.files[0];

            if (!oFile) {
                MessageToast.show("No file selected");
                return;
            }

            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: "array" });
                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    const csv = XLSX.utils.sheet_to_csv(worksheet, { FS: ",", RS: "\n" });

                    MessageToast.show("File read, uploading...");

                    $.ajax({
                        url: "/empsrv/uploadData",
                        method: "POST",
                        contentType: "application/json",
                        data: JSON.stringify({ csv: csv }),
                        success: (aResponse) => {
                            //console.log(aResponse)
                            const oLogModel = new sap.ui.model.json.JSONModel({ logs: aResponse.value });
                            this.byId("UploadLogsTable").setModel(oLogModel, "logsModel");
                            this.byId("UploadLogsTable").setVisible(true);
                            const oTable = this.byId("EmployeeTable");
                            if (oTable) {
                                const oBinding = oTable.getBinding("items");
                                if (oBinding) {
                                    oBinding.refresh();
                                }
                            }
                        },
                        error: (oError) => {
                            console.error("Upload failed:", oError.responseText || oError);
                            MessageToast.show("Upload failed. See console.");
                        }
                    });


                } catch (err) {
                    console.error("XLSX parse error:", err);
                    MessageToast.show("Failed to parse file.");
                }
            };

            reader.onerror = (e) => {
                console.error("FileReader error:", e);
                MessageToast.show("Failed to read file.");
            };

            reader.readAsArrayBuffer(oFile);
        },

        onDeleteOldRecords() {
            $.ajax({
                url: "/empsrv/deleteOldRecords",
                method: "POST",
                contentType: "application/json",
                success: (aResponse) => {
                    if (aResponse.value.length > 0) {
                        const oLogModel = new sap.ui.model.json.JSONModel({ logs: aResponse.value });
                        this.byId("deletedLogsTable").setModel(oLogModel, "deletedLogsModel");
                        this.byId("deletedLogsTable").setVisible(true);
                        const oTable = this.byId("EmployeeTable");
                        if (oTable) {
                            const oBinding = oTable.getBinding("items");
                            if (oBinding) {
                                oBinding.refresh();
                            }
                        }
                    }
                    else {
                        MessageToast.show("No Obsolete Records")
                    }

                },
                error: (oError) => {
                    MessageToast.show("UError Deleting Records: ", oError.responseText);
                }
            });
        }

    });
});
