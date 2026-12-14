sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/base/i18n/Localization",
    "sap/m/Dialog",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/ColumnListItem",
    "sap/m/SearchField",
    "sap/m/Button",
    "sap/m/Label",
    "sap/m/Text",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (Controller, JSONModel, MessageBox, MessageToast, Localization) {
    "use strict";

    // set to true after BankData is added to the service
    var SEND_BANK_DATA = false;

    // Qatar IBAN is 29 characters
    var QATAR_IBAN_REGEX = /^QA\d{2}[A-Z]{4}[A-Z0-9]{21}$/;

    // set to true after CommData is added to the service
    var SEND_COMM_DATA = false;

    // phone number 8 to 15 digits
    var PHONE_REGEX = /^\d{8,15}$/;
    var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    // default probation (3 months) until we read hire defaults
    var CONTRACT_PREFILL = { ProbationPeriod: "3", ProbationUnit: "012" };

    var SECTIONS = [
        "action",
        "personal",
        "organization",
        "payments",
        "bank",
        "communication",
        "contractSchedule",
        "address",
        "education",
        "attachments",
        "validation",
        "review"
    ];

    return Controller.extend(
        "hr.zhrhiringaction.controller.CreateAction",
        {
            _t: function (sKey, aArgs) {
                var oI18nModel = this.getView().getModel("i18n");
                if (!oI18nModel) {
                    return sKey;
                }
                return oI18nModel.getResourceBundle().getText(sKey, aArgs || []);
            },

            onInit: function () {
                var oModel = this.getOwnerComponent().getModel();
                oModel.attachRequestFailed(function (oEvent) {

                    var oResponse = oEvent.getParameter("response");
                    var sUrl = oEvent.getParameter("url") || "";

                    // Handle errors related to Personnel Area Search Help only
                    if (sUrl.indexOf("PersonnalAreaSet") !== -1) {

                        this._handleODataError({
                            responseText: oResponse.responseText,
                            message: oResponse.message
                        });
                    }
                    if (sUrl.indexOf("PositionSet") !== -1) {

                        this._handleODataError({
                            responseText: oResponse.responseText,
                            message: oResponse.message
                        });
                    }

                }, this);
                oModel.setSizeLimit(1000);
                this.getView().setModel(new JSONModel({
                    activeSection: "action"
                }), "ui");

                this.getView().setModel(new JSONModel({
                    ActionType: "",
                    ActionReason: "",
                    EffectiveDate: null,
                    QID: "",
                    FirstHiringDate: null,
                    QIDExpiryDate: null
                }), "action");

                this.getView().setModel(new JSONModel({
                    FirstName: "",
                    LastName: "",
                    DateOfBirth: null,
                    Gender: "",
                    Nationality: "",
                    MaritalStatus: "",
                    Religion: "",
                    Title: "",
                    MarriedSince: null,

                    // Spouse information
                    Wives: [
                        {
                            Sequence: 1,
                            SpouseFirstName: "",
                            SpouseLastName: "",
                            SpouseNationality: "",
                            SpouseBirthDate: null,
                            SpouseQID: "",
                            SpouseQIDExpDate: null

                        }
                    ],

                    // Housing allowance
                    HousingAllowanceCategory: "",

                    // Family information
                    MilitaryAssignment: false,
                    FamilyResidesInQatar: false,
                    NumberOfChildren: ""
                }), "personal");

                this.getView().setModel(new JSONModel({
                    CompanyCode: "",
                    PersonnelArea: "",
                    PersonnelSubarea: "",
                    PersonnelSubareaText: "",
                    Position: "",
                    PositionName: "",
                    OrgUnit: "",
                    OrgUnitName: "",
                    Job: "",
                    JobName: "",
                    JobCategory: "",
                    JobCategoryName: "",
                    EmployeeGroup: "",
                    EmployeeGroupName: "",
                    EmployeeSubgroup: "",
                    EmployeeSubgroupName: ""
                }), "organization");
                this.getView().setModel(new JSONModel({
                    Type: "",
                    Area: "",
                    Group: "",
                    Level: "",
                    Loaded: false,
                    Items: []
                }), "payments");
                this.getView().setModel(new JSONModel({
                    AddressType: "",
                    StreetHouseNo: "",
                    PostalCode: "",
                    City: "",
                    Country: "",
                    CompanyHousing: false,
                    FurnitureType: "",
                    RANumber: "",
                    SpouseStayingInCompanyHouse: false,
                    KahramaaNumber: ""
                }), "address");
                this.getView().setModel(new JSONModel({
                    Educations: [
                        {
                            Sequence: 1,
                            EducationalInstitution: "",
                            StudyType: "",
                            BranchOfStudy: "",
                            Certificate: "",
                            StartDate: null,
                            EndDate: null
                        }
                    ]
                }), "education");
                this.getView().setModel(new JSONModel({
                    Attachments: []
                }), "attachments");
                // bank details (optional)
                this.getView().setModel(new JSONModel({
                    BankKey: "",
                    AccountNumber: "",
                    IBAN: ""
                }), "bank");
                // communication
                this.getView().setModel(new JSONModel({
                    Mobile: "",
                    Email: "",
                    Emergency: ""
                }), "communication");
                // contract & work schedule
                this.getView().setModel(new JSONModel({
                    WorkSchedule: "",
                    TimeMgmtStatus: "",
                    EmploymentPct: 100,
                    Rules: [],
                    RulesKey: "",
                    MissingOrgData: false,
                    DailyHours: "",
                    WeeklyHours: "",
                    MonthlyHours: "",
                    ContractType: "",
                    ProbationPeriod: CONTRACT_PREFILL.ProbationPeriod,
                    ProbationUnit: CONTRACT_PREFILL.ProbationUnit,
                    ContractEndDate: null
                }), "employment");
                this.getView().setModel(new JSONModel({
                    Messages: []
                }), "validation");

                // this._updateActionReasons("HIRING");
            },
            //payments

            onAddPaymentRow: function () {
                var oModel = this.getView().getModel("payments");
                var aItems = oModel.getProperty("/Items") || [];

                aItems.push({
                    WageType: "",
                    WageTypeText: "",
                    Percentage: "",
                    Amount: "",
                    Currency: ""
                });

                oModel.setProperty("/Items", aItems);
            },
            onRefreshPayments: function(){
                this._loadPayments();
            }
            ,
            onDeletePaymentRow: function (oEvent) {
                var oModel = this.getView().getModel("payments");
                var oContext = oEvent.getSource().getBindingContext("payments");
                var sPath = oContext.getPath();
                var iIndex = parseInt(sPath.split("/").pop(), 10);

                var aItems = oModel.getProperty("/Items") || [];
                aItems.splice(iIndex, 1);

                oModel.setProperty("/Items", aItems);
            },

            onAddWife: function () {
                var oModel = this.getView().getModel("personal");
                var aWives = oModel.getProperty("/Wives") || [];
                // Maximum 4 wives
                if (aWives.length >= 4) {
                    sap.m.MessageToast.show(this._t("maxWives"));
                    return;
                }


                aWives.push({
                    Sequence: aWives.length + 1,
                    SpouseFirstName: "",
                    SpouseLastName: "",
                    SpouseNationality: "",
                    SpouseBirthDate: null,
                    SpouseQID: "",
                    SpouseQIDExpDate: null
                });

                oModel.setProperty("/Wives", aWives);
            },

            onRemoveWife: function (oEvent) {
                var oModel = this.getView().getModel("personal");
                var oContext = oEvent.getSource().getBindingContext("personal");
                var sPath = oContext.getPath();
                var iIndex = parseInt(sPath.split("/").pop(), 10);
                var aWives = oModel.getProperty("/Wives") || [];

                if (aWives.length <= 1) {
                    return;
                }

                aWives.splice(iIndex, 1);
                oModel.setProperty("/Wives", aWives);
            },
            onAddEducation: function () {
                var oModel = this.getView().getModel("education");
                var aEducations = oModel.getProperty("/Educations") || [];

                aEducations.push({
                    Sequence: aEducations.length + 1,
                    EducationalInstitution: "",
                    StudyType: "",
                    BranchOfStudy: "",
                    Certificate: "",
                    StartDate: null,
                    EndDate: null
                });

                oModel.setProperty("/Educations", aEducations);
            },

            onRemoveEducation: function (oEvent) {
                var oModel = this.getView().getModel("education");
                var oContext = oEvent.getSource().getBindingContext("education");
                var aEducations = oModel.getProperty("/Educations") || [];
                var iIndex = parseInt(oContext.getPath().split("/").pop(), 10);

                if (aEducations.length <= 1) {
                    return;
                }

                aEducations.splice(iIndex, 1);

                aEducations.forEach(function (oEducation, iIndex) {
                    oEducation.Sequence = iIndex + 1;
                });

                oModel.setProperty("/Educations", aEducations);
            },
            //////////////////////////////////////////////// Attachments
            onAttachmentSelected: function (oEvent) {
                var oUploader = oEvent.getSource();
                var oContext = oUploader.getBindingContext("attachments");
                var oFile = oEvent.getParameter("files")[0];

                if (!oFile || !oContext) {
                    return;
                }

                var oModel = this.getView().getModel("attachments");
                var sPath = oContext.getPath();

                oModel.setProperty(sPath + "/FileName", oFile.name);
                oModel.setProperty(sPath + "/File", oFile);
                //oModel.setProperty(sPath + "/Uploaded", false);
                oModel.setProperty(sPath + "/MimeType", oFile.type);
                oModel.setProperty(sPath + "/FileSize", oFile.size);
                oModel.setProperty(sPath + "/UploadError", "");
            },

            onRemoveAttachment: function (oEvent) {
                var oContext = oEvent.getSource().getBindingContext("attachments");
                var oModel = this.getView().getModel("attachments");
                var sPath = oContext.getPath();

                // Find FileUploader in the same attachment row
                var oRow = oEvent.getSource().getParent();

                var aUploaders = oRow.findAggregatedObjects(true, function (oControl) {
                    return oControl.isA("sap.ui.unified.FileUploader");
                });

                // Clear the actual browser file input
                if (aUploaders.length > 0) {
                    aUploaders[0].clear();
                }

                // Clear attachment model properties
                oModel.setProperty(sPath + "/File", null);
                oModel.setProperty(sPath + "/FileName", "");
                oModel.setProperty(sPath + "/MimeType", "");
                oModel.setProperty(sPath + "/FileSize", 0);
                oModel.setProperty(sPath + "/DocId", "");
                oModel.setProperty(sPath + "/Uploaded", false);
                oModel.setProperty(sPath + "/UploadError", "");
            },

            _uploadPendingAttachments: function () {
                var oView = this.getView();
                var oODataModel = oView.getModel();
                var oAttachmentModel = oView.getModel("attachments");

                var aAttachments = oAttachmentModel.getProperty("/Attachments") || [];

                var aPending = aAttachments.filter(function (oItem) {
                    return oItem.File && !oItem.DocId;
                });

                var that = this;

                return new Promise(function (resolve, reject) {

                    if (!aPending.length) {
                        resolve();
                        return;
                    }

                    function uploadAt(iIndex) {
                        if (iIndex >= aPending.length) {
                            resolve();
                            return;
                        }

                        var oItem = aPending[iIndex];
                        var sPath = "/Attachments/" + aAttachments.indexOf(oItem);
                        var oFile = oItem.File;

                        var sSlug = [
                            encodeURIComponent(oItem.SubfolderId),
                            encodeURIComponent(oFile.name)
                        ].join("|");

                        var sUrl = oODataModel.sServiceUrl.replace(/\/$/, "") +
                            "/AttachmentsSet";

                        var oXhr = new XMLHttpRequest();

                        oXhr.open("POST", sUrl, true);

                        oXhr.setRequestHeader(
                            "X-CSRF-Token",
                            oODataModel.getSecurityToken()
                        );

                        oXhr.setRequestHeader("Slug", sSlug);
                        oXhr.setRequestHeader(
                            "Content-Type",
                            oFile.type || "application/octet-stream"
                        );
                        oXhr.setRequestHeader("Accept", "application/json");

                        oXhr.onload = function () {
                            if (oXhr.status >= 200 && oXhr.status < 300) {
                                try {
                                    var oResponse = JSON.parse(oXhr.responseText);
                                    var oResult = oResponse.d || oResponse;

                                    if (!oResult.DocId) {
                                        throw new Error(
                                            that._t("docIdNotReturned")
                                        );
                                    }

                                    oAttachmentModel.setProperty(
                                        sPath + "/DocId",
                                        oResult.DocId
                                    );

                                    oAttachmentModel.setProperty(
                                        sPath + "/Uploaded",
                                        true
                                    );

                                    oAttachmentModel.setProperty(
                                        sPath + "/UploadError",
                                        ""
                                    );

                                    // Continue with next file
                                    uploadAt(iIndex + 1);

                                } catch (e) {
                                    oAttachmentModel.setProperty(
                                        sPath + "/UploadError",
                                        e.message
                                    );

                                    reject(e);
                                }

                            } else {
                                var sResponse = oXhr.responseText || "";

                                var sError = that._t("uploadFailed", [oXhr.status, oFile.name]);

                                console.error("Upload URL:", sUrl);
                                console.error("Upload Status:", oXhr.status);
                                console.error("Upload Response:", sResponse);

                                oAttachmentModel.setProperty(
                                    sPath + "/UploadError",
                                    sError
                                );
                                reject(new Error(sError + "\nSAP Response: " + sResponse));

                                // reject(new Error(sError + ": " + oFile.name));
                            }
                        };

                        oXhr.onerror = function () {
                            var sError = that._t("networkUploadError", [oFile.name]);

                            oAttachmentModel.setProperty(
                                sPath + "/UploadError",
                                sError
                            );

                            reject(new Error(sError));
                        };

                        // Send actual binary file content
                        oXhr.send(oFile);
                    }

                    // Refresh CSRF token before upload
                    oODataModel.refreshSecurityToken(
                        function () {
                            uploadAt(0);
                        },
                        function () {
                            reject(new Error(that._t("csrfRefreshFailed")));
                        },
                        true
                    );
                });
            },

            // _validateAttachments: function () {
            //     var aAttachments = this.getView()
            //         .getModel("attachments")
            //         .getProperty("/Attachments") || [];

            //     var aMissing = [];

            //     aAttachments.forEach(function (oAttachment) {
            //         if (oAttachment.Mandatory && !oAttachment.File) {
            //             aMissing.push(oAttachment.FolderText);
            //         }
            //     });

            //     if (aMissing.length > 0) {
            //         sap.m.MessageBox.error(
            //             this._t("uploadMandatoryDocuments") +
            //             aMissing.join("\n")
            //         );

            //         return false;
            //     }

            //     return true;
            // },
            ///////////////////////////end of attachments///////////////
            // value helps (personnel subarea / position), search on client side
            _openClientValueHelp: function (oDialog, oTable, sEntitySet) {
                var oVhModel = oTable.getModel("vh");

                oDialog.open();

                if (oVhModel.getProperty("/loaded")) {
                    return;
                }

                oTable.setBusy(true);

                this.getOwnerComponent().getModel().read("/" + sEntitySet, {
                    success: function (oData) {
                        oVhModel.setData({
                            loaded: true,
                            items: (oData && oData.results) || []
                        });
                        oTable.setBusy(false);
                    },
                    error: function () {
                        // error is shown in requestFailed handler
                        oTable.setBusy(false);
                    }
                });
            },

            _applyClientSearch: function (oTable, aPaths, sValue) {
                var oBinding = oTable.getBinding("items");
                var sSearch = (sValue || "").trim();

                if (!oBinding) {
                    return;
                }

                if (!sSearch) {
                    oBinding.filter([]);
                    return;
                }

                oBinding.filter([
                    new sap.ui.model.Filter({
                        filters: aPaths.map(function (sPath) {
                            return new sap.ui.model.Filter({
                                path: sPath,
                                operator: sap.ui.model.FilterOperator.Contains,
                                value1: sSearch,
                                caseSensitive: false
                            });
                        }),
                        and: false
                    })
                ]);
            },

            onPersonnelSubareaValueHelp: function () {
                var oView = this.getView();

                if (!this._oPersonnelSubareaDialog) {

                    var oTable = new sap.m.Table({
                        mode: "SingleSelectLeft",
                        includeItemInSelection: true,
                        growing: true,
                        growingThreshold: 50,
                        growingScrollToLoad: true,
                        columns: [
                            new sap.m.Column({
                                header: new sap.m.Label({ text: this._t("personnelArea") })
                            }),
                            new sap.m.Column({
                                header: new sap.m.Label({ text: this._t("personnelSubarea") })
                            }),
                            new sap.m.Column({
                                header: new sap.m.Label({ text: this._t("description") }),
                                width: "50%"
                            })
                        ]
                    });

                    oTable.setModel(new JSONModel({ loaded: false, items: [] }), "vh");

                    oTable.bindItems({
                        path: "vh>/items",
                        templateShareable: false,
                        template: new sap.m.ColumnListItem({
                            type: "Active",
                            cells: [
                                new sap.m.Text({ text: "{vh>PersonSub}" }),
                                new sap.m.Text({ text: "{vh>PersonArea}" }),
                                new sap.m.Text({ text: "{vh>AreaText}" })
                            ]
                        })
                    });

                    var oSearchField = new sap.m.SearchField({
                        width: "100%",
                        placeholder: this._t("searchPersonnelSubarea"),
                        liveChange: function (oEvent) {
                            this._applyClientSearch(
                                oTable,
                                ["PersonSub", "PersonArea", "AreaText"],
                                oEvent.getParameter("newValue")
                            );
                        }.bind(this)
                    });

                    this._oPersonnelSubareaDialog = new sap.m.Dialog({
                        title: this._t("selectPersonnelSubarea"),
                        contentWidth: "650px",
                        contentHeight: "450px",
                        resizable: true,
                        draggable: true,
                        content: [
                            oSearchField,
                            oTable
                        ],
                        beginButton: new sap.m.Button({
                            text: this._t("select"),
                            type: "Emphasized",
                            press: function () {
                                var oSelectedItem = oTable.getSelectedItem();

                                if (!oSelectedItem) {
                                    sap.m.MessageToast.show(
                                        this._t("pleaseSelectPersonnelSubarea")
                                    );
                                    return;
                                }

                                this._setPersonnelSubareaData(
                                    oSelectedItem.getBindingContext("vh").getObject()
                                );
                                this.byId("personnelSubarea").setValueState("None");

                                this._oPersonnelSubareaDialog.close();
                            }.bind(this)
                        }),
                        endButton: new sap.m.Button({
                            text: this._t("cancel"),
                            press: function () {
                                this._oPersonnelSubareaDialog.close();
                            }.bind(this)
                        })
                    });

                    this._oPersonnelSubareaTable = oTable;
                    oView.addDependent(this._oPersonnelSubareaDialog);
                }

                this._openClientValueHelp(
                    this._oPersonnelSubareaDialog,
                    this._oPersonnelSubareaTable,
                    "PersonnalAreaSet"
                );
            },
            onPersonnelSubareaChange: function (oEvent) {

                var sValue = oEvent.getParameter("value").trim();
                var oInput = oEvent.getSource();
                var oOrganizationModel = this.getView().getModel("organization");
                var oODataModel = this.getView().getModel();
                var that = this;

                if (!sValue) {
                    this._clearPersonnelSubareaData();
                    oInput.setValueState("None");
                    return;
                }

                // Avoid another backend call if the selected value is unchanged
                // if (sValue === oOrganizationModel.getProperty("/PersonnelSubarea")) {
                //   return;
                //}

                // Clear previously populated data
                this._clearPersonnelSubareaData(false);

                oInput.setValueState("None");

                var aFilters = [
                    new sap.ui.model.Filter(
                        "PersonArea",
                        sap.ui.model.FilterOperator.EQ,
                        sValue
                    )
                ];

                oODataModel.read("/PersonnalAreaSet", {
                    filters: aFilters,

                    success: function (oData) {

                        if (!oData.results || oData.results.length === 0) {

                            that._clearPersonnelSubareaData();

                            oInput.setValueState("Error");
                            oInput.setValueStateText(
                                that._t("invalidPersonnelSubarea")
                            );

                            sap.m.MessageBox.error(
                                that._t("personnelSubareaNotExist", [sValue])
                            );

                            return;
                        }

                        if (oData.results.length > 1) {

                            that._clearPersonnelSubareaData();

                            oInput.setValueState("Error");
                            oInput.setValueStateText(
                                that._t("multiplePersonnelSubareaMatches")
                            );

                            sap.m.MessageBox.warning(
                                that._t("multiplePersonnelSubareaMatchesDetails")
                            );

                            return;
                        }

                        var oSelectedData = oData.results[0];

                        that._setPersonnelSubareaData(oSelectedData);

                        oInput.setValueState("Success");
                    },

                    error: function () {

                        that._clearPersonnelSubareaData();

                        oInput.setValueState("Error");
                        oInput.setValueStateText(
                            that._t("unableValidatePersonnelSubarea")
                        );

                        sap.m.MessageBox.error(
                            that._t("errorValidatePersonnelSubarea")
                        );
                    }
                });
            },
            _clearPersonnelSubareaData: function (bClearSubarea) {

                var oModel = this.getView().getModel("organization");

                if (bClearSubarea !== false) {
                    oModel.setProperty("/PersonnelSubarea", "");
                }

                oModel.setProperty("/PersonnelArea", "");
                oModel.setProperty("/PersonnelSubareaText", "");
            },
            _setPersonnelSubareaData: function (oData) {

                var oModel = this.getView().getModel("organization");

                oModel.setProperty("/PersonnelArea", oData.PersonSub);
                oModel.setProperty("/PersonnelSubarea", oData.PersonArea);
                oModel.setProperty("/PersonnelSubareaText", oData.AreaText);
            },
            /////////////////////////////////////////
            _loadRequiredAttachments: function (sEmployeeGroup) {
                var oView = this.getView();
                var oODataModel = oView.getModel();
                var oAttachmentModel = oView.getModel("attachments");

                if (!sEmployeeGroup) {
                    oAttachmentModel.setProperty("/Attachments", []);
                    return;
                }

                oODataModel.read("/AttachmentRequirementSet", {
                    filters: [
                        new sap.ui.model.Filter(
                            "EmployeeGroup",
                            sap.ui.model.FilterOperator.EQ,
                            sEmployeeGroup
                        )
                    ],

                    success: function (oData) {
                        console.log(oData.results);
                        var aAttachments = (oData.results || []).map(function (oItem) {
                            return {
                                EmployeeGroup: oItem.EmployeeGroup,
                                FolderId: oItem.FolderId,
                                SubfolderId: oItem.SubfolderId,
                                FolderText: oItem.FolderText,
                                SubfolderText: oItem.SubfolderText,
                                ObjectType: oItem.ObjectType,
                                Mandatory: oItem.Mandatory === true ||
                                    oItem.Mandatory === "X",

                                FileName: "",
                                File: null,
                                Uploaded: false
                            };
                        });

                        oAttachmentModel.setProperty(
                            "/Attachments",
                            aAttachments
                        );
                    },

                    error: function () {
                        oAttachmentModel.setProperty("/Attachments", []);

                        sap.m.MessageBox.error(
                            this._t("unableLoadAttachments")
                        );
                    }.bind(this)
                });
            },
            /////////////////////////////////////position///////////////////////
            onPositionValue: function () {
                var oView = this.getView();

                if (!this._oPositionDialog) {

                    var oTable = new sap.m.Table({
                        mode: "SingleSelectLeft",
                        includeItemInSelection: true,
                        growing: true,
                        growingThreshold: 50,
                        growingScrollToLoad: true,

                        columns: [
                            new sap.m.Column({
                                header: new sap.m.Label({
                                    text: this._t("positionId")
                                })
                            }),
                            new sap.m.Column({
                                header: new sap.m.Label({
                                    text: this._t("positionName")
                                })
                            }),
                            new sap.m.Column({
                                header: new sap.m.Label({
                                    width: "190px",
                                    text: this._t("organizationalUnit")
                                })
                            }),
                            new sap.m.Column({
                                header: new sap.m.Label({
                                    text: this._t("job")
                                })
                            }),
                            new sap.m.Column({
                                header: new sap.m.Label({
                                    width: "150px",
                                    text: this._t("employeeGroup")
                                })
                            }),
                            new sap.m.Column({
                                header: new sap.m.Label({
                                    width: "200px",
                                    text: this._t("employeeSubgroup")
                                })
                            })
                        ]
                    });

                    oTable.setModel(new JSONModel({ loaded: false, items: [] }), "vh");

                    oTable.bindItems({
                        path: "vh>/items",
                        templateShareable: false,
                        template: new sap.m.ColumnListItem({
                            type: "Active",
                            cells: [
                                new sap.m.Text({ text: "{vh>PositionID}" }),
                                new sap.m.Text({ text: "{vh>PositionName}" }),
                                new sap.m.Text({ text: "{vh>OrgUnitName}" }),
                                new sap.m.Text({ text: "{vh>JobName}" }),
                                new sap.m.Text({ text: "{vh>EmpGroupName}" }),
                                new sap.m.Text({ text: "{vh>EmpSubgroupName}" })
                            ]
                        })
                    });

                    var oSearchField = new sap.m.SearchField({
                        width: "100%",
                        placeholder: this._t("searchPosition"),
                        liveChange: function (oEvent) {
                            this._applyClientSearch(
                                oTable,
                                ["PositionID", "PositionName", "OrgUnitName",
                                    "JobName", "EmpGroupName", "EmpSubgroupName"],
                                oEvent.getParameter("newValue")
                            );
                        }.bind(this)
                    });

                    this._oPositionDialog = new sap.m.Dialog({
                        title: this._t("selectPosition"),
                        contentWidth: "1050px",
                        contentHeight: "500px",
                        resizable: true,
                        draggable: true,

                        content: [
                            oSearchField,
                            oTable
                        ],

                        beginButton: new sap.m.Button({
                            text: this._t("select"),
                            type: "Emphasized",

                            press: function () {

                                var oSelectedItem = oTable.getSelectedItem();

                                if (!oSelectedItem) {
                                    sap.m.MessageToast.show(
                                        this._t("pleaseSelectPosition")
                                    );
                                    return;
                                }

                                this._setPositionData(
                                    oSelectedItem.getBindingContext("vh").getObject()
                                );
                                this.byId("positionInput").setValueState("None");

                                this._oPositionDialog.close();

                            }.bind(this)
                        }),

                        endButton: new sap.m.Button({
                            text: this._t("cancel"),
                            press: function () {
                                this._oPositionDialog.close();
                            }.bind(this)
                        })
                    });

                    this._oPositionTable = oTable;
                    oView.addDependent(this._oPositionDialog);
                }

                this._openClientValueHelp(
                    this._oPositionDialog,
                    this._oPositionTable,
                    "PositionSet"
                );
            },
            _setPositionData: function (oData) {

                var oModel = this.getView().getModel("organization");

                oModel.setProperty("/Position", oData.PositionID);
                oModel.setProperty("/PositionName", oData.PositionName);

                oModel.setProperty("/OrgUnit", oData.OrgUnit);
                oModel.setProperty("/OrgUnitName", oData.OrgUnitName);

                oModel.setProperty("/Job", oData.Job);
                oModel.setProperty("/JobName", oData.JobName);

                oModel.setProperty("/JobCategory", oData.JobCateg);
                oModel.setProperty("/JobCategoryName", oData.JobCategName);

                oModel.setProperty("/EmployeeGroup", oData.EmpGroup);
                oModel.setProperty("/EmployeeGroupName", oData.EmpGroupName);

                oModel.setProperty("/EmployeeSubgroup", oData.EmpSubgroup);
                oModel.setProperty("/EmployeeSubgroupName", oData.EmpSubgroupName);
                ///load attachments
                this._loadRequiredAttachments(oData.EmpGroup);
            },
            _clearPositionData: function (bClearPosition) {

                var oModel = this.getView().getModel("organization");

                if (bClearPosition !== false) {
                    oModel.setProperty("/Position", "");
                }

                oModel.setProperty("/PositionName", "");

                oModel.setProperty("/OrgUnit", "");
                oModel.setProperty("/OrgUnitName", "");

                oModel.setProperty("/Job", "");
                oModel.setProperty("/JobName", "");

                oModel.setProperty("/JobCategory", "");
                oModel.setProperty("/JobCategoryName", "");

                oModel.setProperty("/EmployeeGroup", "");
                oModel.setProperty("/EmployeeGroupName", "");

                oModel.setProperty("/EmployeeSubgroup", "");
                oModel.setProperty("/EmployeeSubgroupName", "");
            },
            onPositionChange: function (oEvent) {

                var sPosition = oEvent.getParameter("value").trim();
                var oInput = oEvent.getSource();
                var oModel = this.getView().getModel("organization");
                var that = this;

                // Empty value
                if (!sPosition) {
                    this._clearPositionData();
                    oInput.setValueState("None");
                    return;
                }

                // Check whether position is already selected through Value Help
                //  if (sPosition === oModel.getProperty("/Position")) {
                //    return;
                //}

                // Clear previous dependent data
                this._clearPositionData(false);

                oInput.setValueState("None");

                // Validate position against backend
                this.getView().getModel().read("/PositionSet", {
                    filters: [
                        new sap.ui.model.Filter(
                            "PositionID",
                            sap.ui.model.FilterOperator.EQ,
                            sPosition
                        )
                    ],

                    success: function (oData) {

                        if (oData.results && oData.results.length === 1) {

                            var oPosition = oData.results[0];

                            that._setPositionData(oPosition);

                            oInput.setValueState("Success");

                        } else {

                            that._clearPositionData();

                            oInput.setValueState("Error");
                            oInput.setValueStateText(
                                that._t("invalidPosition")
                            );

                            sap.m.MessageBox.error(
                                that._t("positionNotExist", [sPosition])
                            );
                        }
                    },

                    error: function () {

                        that._clearPositionData();

                        oInput.setValueState("Error");
                        oInput.setValueStateText(
                            that._t("unableValidatePosition")
                        );

                        sap.m.MessageBox.error(
                            that._t("errorValidatePosition")
                        );
                    }
                });
            },
            ////////////////////////////////end of positions////////////////////////////////////
            _handleODataError: function (oError) {
                var sMessage = this._t("unexpectedError");

                try {
                    var oResponse = JSON.parse(oError.responseText);

                    // Main OData error message
                    if (oResponse.error &&
                        oResponse.error.message) {

                        sMessage = oResponse.error.message.value ||
                            oResponse.error.message;
                    }

                    // Detailed backend messages
                    var aDetails =
                        oResponse.error &&
                        oResponse.error.innererror &&
                        oResponse.error.innererror.errordetails;

                    if (aDetails && aDetails.length > 0) {
                        sMessage = aDetails
                            .filter(function (oItem) {
                                return oItem.severity === "error" ||
                                    oItem.severity === "E";
                            })
                            .map(function (oItem) {
                                return oItem.message;
                            })
                            .join("\n");
                    }

                } catch (e) {
                    if (oError.message) {
                        sMessage = oError.message;
                    }
                }

                sap.m.MessageBox.error(sMessage, {
                    title: this._t("backendError")
                });
            },
            onActionTypeChange: function (oEvent) {
                //debugger;
                var sActionType = oEvent.getSource().getSelectedKey();
                var oView = this.getView();
                var oActionModel = oView.getModel("action");
                var oReasonSelect = this.byId("actionReason");
                var oODataModel = this.getOwnerComponent().getModel();

                // Clear the previously selected reason
                oActionModel.setProperty("/ActionReason", "");
                oReasonSelect.setSelectedKey("");

                // Clear existing reason items while reloading
                oReasonSelect.unbindItems();
                oReasonSelect.setBusy(true);

                if (!sActionType) {
                    oReasonSelect.setBusy(false);
                    return;
                }

                oODataModel.read("/ActionReasonSet", {
                    filters: [
                        new sap.ui.model.Filter(
                            "ActionType",
                            sap.ui.model.FilterOperator.EQ,
                            sActionType
                        )
                    ],

                    success: function (oData) {
                        var oReasonModel = new sap.ui.model.json.JSONModel({
                            results: oData.results
                        });

                        oReasonSelect.setModel(oReasonModel, "reasons");

                        oReasonSelect.bindItems({
                            path: "reasons>/results",
                            template: new sap.ui.core.Item({
                                key: "{reasons>Code}",
                                text: "{reasons>Description}"
                            }),
                            templateShareable: false
                        });

                        oReasonSelect.setBusy(false);
                    },

                    error: function () {
                        oReasonSelect.setBusy(false);

                        sap.m.MessageBox.error(
                            this._t("failedLoadActionReasons")
                        );
                    }.bind(this)
                });
            },

            onSectionPress: function (oEvent) {

                var sCurrent = this.getView()
                    .getModel("ui")
                    .getProperty("/activeSection");
                // debugger;
                if (sCurrent == 'action') {
                    // this.onValidate();
                    //var aMessages = this.getView().getModel("validation")
                    //  .getProperty("/Messages");
                    // debugger;
                    //if (aMessages.length == 0) {
                    var oItem = oEvent.getSource();
                    var oCustomData = oItem.data("section");
                    if (oCustomData) {
                        this._setSection(oCustomData);
                    }
                    //}
                } else {

                    var oItem = oEvent.getSource();
                    var oCustomData = oItem.data("section");
                    if (oCustomData) {
                        this._setSection(oCustomData);
                    }
                }
            },

            _setSection: function (sSection) {
                if (SECTIONS.indexOf(sSection) === -1) {
                    return;
                }

                this.getView()
                    .getModel("ui")
                    .setProperty("/activeSection", sSection);
                if (sSection === "review") {
                    this._refreshReviewSummary();
                }
                if (sSection === "payments") {
                    //this._loadPayments();
                    var oPaymentModel = this.getView().getModel("payments");

                    if (!oPaymentModel.getProperty("/Loaded")) {
                        this._loadPayments();
                    }
                }
                if (sSection === "contractSchedule") {
                    this._onEnterContractSchedule();
                }
            },

            _loadPayments: function () {
                debugger;

                var oView = this.getView();
                var oPaymentModel = oView.getModel("payments");
                var oODataModel = this.getOwnerComponent().getModel();

                // Avoid reloading when navigating back
                // if (oPaymentModel.getProperty("/Loaded")) {
                //     return;
                // }

                var oOrganization = oView.getModel("organization").getData();
                var oAction = oView.getModel("action").getData();

                // Build filters from application data
                var aFilters = [
                    new sap.ui.model.Filter(
                        "Bukrs",
                        sap.ui.model.FilterOperator.EQ,
                        oOrganization.CompanyCode
                    ),
                    new sap.ui.model.Filter(
                        "Werks",
                        sap.ui.model.FilterOperator.EQ,
                        oOrganization.PersonnelArea
                    ),
                    new sap.ui.model.Filter(
                        "Btrtl",
                        sap.ui.model.FilterOperator.EQ,
                        oOrganization.PersonnelSubarea
                    ),
                    new sap.ui.model.Filter(
                        "Persg",
                        sap.ui.model.FilterOperator.EQ,
                        oOrganization.EmployeeGroup
                    ),
                    new sap.ui.model.Filter(
                        "Persk",
                        sap.ui.model.FilterOperator.EQ,
                        oOrganization.EmployeeSubgroup
                    ),
                    new sap.ui.model.Filter(
                        "Massn",
                        sap.ui.model.FilterOperator.EQ,
                        oAction.ActionType
                    ),
                    new sap.ui.model.Filter(
                        "Massg",
                        sap.ui.model.FilterOperator.EQ,
                        oAction.ActionReason
                    )
                ];

                oView.byId("paymentsSection").setBusy(true);

                oODataModel.read("/PaymentSet", {

                    filters: aFilters,

                    success: function (oData) {

                        var aResults = oData.results || [];

                        if (aResults.length > 0) {

                            oPaymentModel.setProperty("/Type", aResults[0].Type);
                            oPaymentModel.setProperty("/Area", aResults[0].Area);
                            oPaymentModel.setProperty("/Group", aResults[0].Group);
                            oPaymentModel.setProperty("/Level", aResults[0].Level);

                            var aPayments = aResults.map(function (oItem) {
                                return {
                                    WageType: oItem.WageType,
                                    WageTypeText: oItem.WageTypeText,
                                    Percentage: oItem.Percentage,
                                    Amount: oItem.Amount,
                                    Currency: oItem.Currency
                                };
                            });

                            oPaymentModel.setProperty("/Items", aPayments);

                        } else {
                            oPaymentModel.setProperty("/Items", []);
                        }

                        oPaymentModel.setProperty("/Loaded", true);
                        oView.byId("paymentsSection").setBusy(false);

                    }.bind(this),

                    error: function (oError) {

                        oView.byId("paymentsSection").setBusy(false);
                        oPaymentModel.setProperty("/Loaded", false);
                        this._handleODataError(oError);

                    }.bind(this)

                });
            },
            _applyTitleGenderFilter: function (sMinistryGender) {
                var that = this;
                var oView = this.getView();
                var oPersonalModel = oView.getModel("personal");
                var oTitleSelect = oView.byId("titleSelect");

                var sGender = (sMinistryGender || "")
                    .toString()
                    .trim()
                    .toUpperCase();

                var sGenderKey;

                if (sGender === "MALE" || sGender === "M" || sGender === "1") {
                    sGenderKey = "1";
                } else if (sGender === "FEMALE" || sGender === "F" || sGender === "2") {
                    sGenderKey = "2";
                } else {
                    sGenderKey = "";
                }

                // Store gender returned from Ministry
                oPersonalModel.setProperty("/Gender", sGenderKey);

                // Clear previously selected title
                //oPersonalModel.setProperty("/Title", "");

                var oBinding = oTitleSelect.getBinding("items");

                if (!oBinding) {
                    console.error("Title items binding not found");
                    return;
                }

                if (!sGenderKey) {
                    oBinding.filter([]);
                    oTitleSelect.setEnabled(false);

                    sap.m.MessageBox.warning(
                        that._t("cannotDetermineGender")
                    );

                    return;
                }

                var oFilter = new sap.ui.model.Filter(
                    "Gender",
                    sap.ui.model.FilterOperator.EQ,
                    sGenderKey
                );

                oBinding.filter([oFilter]);

                oTitleSelect.setEnabled(true);
            },
            onGetMinistryData: function () {
                var that = this;
                var oView = this.getView();
                var oActionModel = oView.getModel("action");
                var sQID = oActionModel.getProperty("/QID");
                var dExpiryDate = oActionModel.getProperty("/QIDExpiryDate");

                if (!sQID || !/^\d{11}$/.test(sQID)) {
                    sap.m.MessageBox.error(
                        that._t("validQid11Digits")
                    );
                    this.byId("qid").focus();
                    return;
                }
                // Validate expiry date is entered
                if (!dExpiryDate) {
                    sap.m.MessageBox.error(
                        that._t("enterQidExpiryDate")
                    );
                    this.byId("qidExpiryDate").focus();
                    return;
                }
                // Validate expiry date is entered
                if (!dExpiryDate) {
                    sap.m.MessageBox.warning(
                        that._t("enterQidExpiryDate")
                    );
                    this.byId("qidExpiryDate").focus();
                    return;
                }

                // Validate expiry date is a valid date
                var oExpiryDate = dExpiryDate instanceof Date
                    ? dExpiryDate
                    : new Date(dExpiryDate);

                if (isNaN(oExpiryDate.getTime())) {
                    sap.m.MessageBox.warning(
                        that._t("validQidExpiryDate")
                    );
                    this.byId("qidExpiryDate").focus();
                    return;
                }

                // Compare dates without considering time
                var oToday = new Date();
                oToday.setHours(0, 0, 0, 0);
                oExpiryDate.setHours(0, 0, 0, 0);

                if (oExpiryDate < oToday) {
                    sap.m.MessageBox.error(
                        that._t("qidExpired")
                    );
                    this.byId("qidExpiryDate").focus();
                    return;
                }

                // Format date as YYYY-MM-DD for the OData key
                var sExpiryDate =
                    oExpiryDate.getFullYear() +

                    String(oExpiryDate.getMonth() + 1).padStart(2, "0") +

                    String(oExpiryDate.getDate()).padStart(2, "0");

                this._readMinistryData(sQID, sExpiryDate);
            },
            _readMinistryData: function (sQID, sExpiryDate) {
                var oView = this.getView();
                var oModel = this.getOwnerComponent().getModel();
                var that = this;

                oView.setBusy(true);

                // Encode key values using OData V2 key syntax
                var sPath = "/" + oModel.createKey("MinistryQIDLookupSet", {
                    QID: sQID,
                    ExpiryDate: sExpiryDate
                });

                oModel.read(sPath, {
                    success: function (oData) {
                        var oActionModel = oView.getModel("action");

                        oView.setBusy(false);

                        // QID not found returns empty data
                        if (!oData || (!oData.ENG_NAME1 || !oData.ENG_NAME1.trim()) &&
                            (!oData.ARB_NAME1 || !oData.ARB_NAME1.trim())) {
                            sap.m.MessageBox.error(
                                that._t("failedRetrieveMinistryData")
                            );
                            return;
                        }

                        // display texts
                        var bArabic = (Localization.getLanguage() || "").toLowerCase().indexOf("ar") === 0;
                        var sGender = String(oData.SEX || "").trim().toUpperCase();

                        oData.NationalityText = (bArabic && oData.NAT_CODE_TEXT_AR) ?
                            oData.NAT_CODE_TEXT_AR : oData.NAT_CODE_TEXT_EN;

                        if (sGender === "MALE" || sGender === "M" || sGender === "1") {
                            oData.GenderText = that._t("male");
                        } else if (sGender === "FEMALE" || sGender === "F" || sGender === "2") {
                            oData.GenderText = that._t("female");
                        } else {
                            oData.GenderText = oData.SEX;
                        }

                        oData.ExpiryDateText = that._formatMinistryDate(oData.ExpiryDate);

                        // Store returned ministry information
                        oActionModel.setProperty("/MinistryData", oData);
                        oActionModel.setProperty("/MinistryDataRetrieved", true);
                        that._applyTitleGenderFilter(oData.SEX);

                        sap.m.MessageToast.show(
                            that._t("ministryDataRetrieved")
                        );
                    },

                    error: function () {
                        oView.setBusy(false);

                        sap.m.MessageBox.error(
                            that._t("failedRetrieveMinistryData")
                        );
                    }
                });
            },

            // ministry date to dd/MM/yyyy
            _formatMinistryDate: function (sDate) {
                var aMatch = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(String(sDate || "").trim());

                return aMatch ? aMatch[3] + "/" + aMatch[2] + "/" + aMatch[1] : (sDate || "");
            },

            _formatDateForOData: function (vDate) {
                if (!vDate) {
                    return null;
                }

                var oDate = vDate instanceof Date
                    ? vDate
                    : new Date(vDate);

                // Use local calendar date, not UTC conversion
                return new Date(Date.UTC(
                    oDate.getFullYear(),
                    oDate.getMonth(),
                    oDate.getDate()
                ));
            },
            onSpouseNationalityChange: function (oEvent) {
                // clear spouse QID if not qatari
                var oContext = oEvent.getSource().getBindingContext("personal");
                var sKey = oEvent.getParameter("selectedItem") ?
                    oEvent.getParameter("selectedItem").getKey() : "";

                if (oContext && sKey !== "QA") {
                    var oPersonalModel = oContext.getModel();
                    oPersonalModel.setProperty(oContext.getPath() + "/SpouseQID", "");
                    oPersonalModel.setProperty(oContext.getPath() + "/SpouseQIDExpDate", null);
                }
            },
            // bSilent: no popups (used from onCreate)
            onValidate: function (oEvent, bSilent) {
                //  if (!this._validateAttachments()) {
                //  return false;
                //}

                var oView = this.getView();
                var that = this;

                var oAction = oView.getModel("action").getData();
                var oPersonal = oView.getModel("personal").getData();
                var oOrganization = oView.getModel("organization").getData();
                var oAddress = oView.getModel("address").getData();
                var oEducation = oView.getModel("education").getData();
                // var oAttachments = oView.getModel("attachments").getData();
                var aAttachments = this.getView()
                    .getModel("attachments")
                    .getProperty("/Attachments") || [];

                var aMissing = [];

                aAttachments.forEach(function (oAttachment) {
                    if (oAttachment.Mandatory && !oAttachment.File) {
                        aMissing.push(oAttachment.FolderText);
                    }
                });



                var aMessages = [];

                // Helper: add validation error
                var addError = function (sField, sMessage) {
                    aMessages.push({
                        Severity: "E",
                        Field: sField,
                        Message: sMessage
                    });
                };

                // Helper: check empty values
                var isEmpty = function (vValue) {
                    return vValue === null ||
                        vValue === undefined ||
                        String(vValue).trim() === "";
                };

                // Helper: validate dates
                var isValidDate = function (vDate) {
                    if (vDate instanceof Date) {
                        return !isNaN(vDate.getTime());
                    }

                    if (typeof vDate === "string" && vDate.trim()) {
                        return !isNaN(new Date(vDate).getTime());
                    }

                    return false;
                };
                var t = this._t.bind(this);

                if (aMissing.length > 0) {
                    addError(
                        t("attachments"),
                        t("uploadMandatoryDocuments") + "\n" +
                        aMissing.join("\n")
                    );
                }

                // =====================================================
                // 1. ACTION INFORMATION
                // =====================================================

                if (!oAction.MinistryDataRetrieved) {
                    addError(t("ministryInformation"), t("retrieveMinistryBeforeProceeding"));
                }

                if (isEmpty(oAction.ActionType)) {
                    addError(t("actionType"), t("actionTypeMandatory"));
                }

                if (isEmpty(oAction.ActionReason)) {
                    addError(t("actionReason"), t("actionReasonMandatory"));
                }

                if (!isValidDate(oAction.EffectiveDate)) {
                    addError(t("effectiveDate"), t("validEffectiveDate"));
                }

                if (isEmpty(oAction.QID)) {
                    addError(t("qid"), t("qidMandatory"));
                }

                if (!isValidDate(oAction.QIDExpiryDate)) {
                    addError(t("qidExpiryDate"), t("validQidExpiryDate"));
                }

                if (isEmpty(oOrganization.Position)) {
                    addError(t("position"), t("positionMandatory"));
                }

                // =====================================================
                // 2. PERSONAL INFORMATION
                // =====================================================

                if (isEmpty(oPersonal.Title)) {
                    addError(t("title"), t("titleMandatory"));
                }

                if (isEmpty(oPersonal.CountryOfBirth)) {
                    addError(t("countryOfBirth"), t("countryBirthMandatory"));
                }

                if (isEmpty(oPersonal.MotherTongue)) {
                    addError(t("motherTongue"), t("motherTongueMandatory"));
                }

                if (isEmpty(oPersonal.Religion)) {
                    addError(t("religion"), t("religionMandatory"));
                }

                if (isEmpty(oPersonal.MaritalStatus)) {
                    addError(t("maritalStatus"), t("maritalStatusMandatory"));
                }

                // =====================================================
                // 3. SPOUSE INFORMATION
                // Visible only when Married
                // =====================================================

                if (oPersonal.MaritalStatus === "1") {

                    if (!isValidDate(oPersonal.MarriedSince)) {
                        addError(t("marriedSince"), t("marriedSinceMandatory"));
                    }

                    var aWives = oPersonal.Wives || [];

                    if (aWives.length === 0) {
                        addError(t("spouseInformation"), t("atLeastOneWife"));
                    }

                    aWives.forEach(function (oWife, i) {

                        var sPrefix = t("wifeNumber", [i + 1]) + " - ";
                        var addWifeError = function (sLabelKey, sMessageKey) {
                            addError(sPrefix + t(sLabelKey), sPrefix + t(sMessageKey));
                        };

                        if (isEmpty(oWife.SpouseFirstName)) {
                            addWifeError("firstName", "spouseFirstNameMandatory");
                        }

                        if (isEmpty(oWife.SpouseLastName)) {
                            addWifeError("lastName", "spouseLastNameMandatory");
                        }

                        if (isEmpty(oWife.SpouseNationality)) {
                            addWifeError("nationality", "spouseNationalityMandatory");
                        }

                        if (!isValidDate(oWife.SpouseBirthDate)) {
                            addWifeError("birthDate", "spouseBirthDateMandatory");
                        }

                        // QID fields are visible only for Qatari spouses
                        if (oWife.SpouseNationality === "QA") {

                            if (isEmpty(oWife.SpouseQID)) {
                                addWifeError("qid", "spouseQidMandatory");
                            }

                            if (!isValidDate(oWife.SpouseQIDExpDate)) {
                                addWifeError("qidExpiryDate", "spouseQidExpiryMandatory");
                            }
                        }

                    });
                }

                // =====================================================
                // 4. ORGANIZATIONAL DATA
                // =====================================================

                if (isEmpty(oOrganization.PersonnelSubarea)) {
                    addError(t("personnelSubarea"), t("personnelSubareaMandatory"));
                }

                // =====================================================
                // 5. ADDRESS INFORMATION
                // =====================================================

                if (isEmpty(oAddress.AddressType)) {
                    addError(t("addressType"), t("addressTypeMandatory"));
                }

                if (isEmpty(oAddress.StreetHouseNo)) {
                    addError(t("streetAndHouseNo"), t("streetHouseMandatory"));
                }

                if (isEmpty(oAddress.PostalCode)) {
                    addError(t("postalCode"), t("postalCodeMandatory"));
                }

                if (isEmpty(oAddress.City)) {
                    addError(t("city"), t("cityMandatory"));
                }

                if (isEmpty(oAddress.Country)) {
                    addError(t("countryRegionKey"), t("countryRegionMandatory"));
                }

                // Company Housing additional fields
                if (oAddress.CompanyHousing === true) {

                    if (isEmpty(oAddress.FurnitureType)) {
                        addError(t("furnitureType"), t("furnitureTypeMandatory"));
                    }

                    if (isEmpty(oAddress.RANumber)) {
                        addError(t("raNumber"), t("raNumberMandatory"));
                    }

                    if (isEmpty(oAddress.KahramaaNumber)) {
                        addError(t("kahramaaNumber"), t("kahramaaMandatory"));
                    }
                }

                // =====================================================
                // 6. EDUCATION INFORMATION
                // At least one education entry is required
                // =====================================================

                var aEducations = oEducation.Educations || [];

                if (aEducations.length === 0) {

                    addError(t("education"), t("atLeastOneEducation"));

                } else {

                    aEducations.forEach(function (oEdu, i) {

                        var sPrefix = t("educationNumber", [i + 1]) + " - ";
                        var addEduError = function (sLabelKey, sMessageKey) {
                            addError(sPrefix + t(sLabelKey), sPrefix + t(sMessageKey));
                        };

                        if (isEmpty(oEdu.EducationalInstitution)) {
                            addEduError("educationalInstitution", "educationalInstitutionMandatory");
                        }

                        if (isEmpty(oEdu.StudyType)) {
                            addEduError("studyType", "studyTypeMandatory");
                        }

                        if (isEmpty(oEdu.BranchOfStudy)) {
                            addEduError("branchOfStudy", "branchStudyMandatory");
                        }

                        if (isEmpty(oEdu.Certificate)) {
                            addEduError("certificate", "certificateMandatory");
                        }

                        if (!isValidDate(oEdu.StartDate)) {
                            addEduError("startDate", "startDateMandatory");
                        }

                        if (!isValidDate(oEdu.EndDate)) {
                            addEduError("endDate", "endDateMandatory");
                        }

                        // End date must not be before start date
                        if (
                            isValidDate(oEdu.StartDate) &&
                            isValidDate(oEdu.EndDate) &&
                            oEdu.EndDate < oEdu.StartDate
                        ) {
                            addEduError("endDate", "endDateBeforeStartDate");
                        }

                    });
                }

                // =====================================================
                // 7. BANK DETAILS
                // =====================================================

                var oBank = this._getBankState();

                if (oBank.used) {

                    // bank key required if any bank field is filled
                    if (!oBank.bankKey) {
                        addError(t("bankKey"), t("bankKeyMandatory"));
                    } else if (!oBank.bankKeyValid) {
                        addError(t("bankKey"), t("invalidBankKey"));
                    }

                    // account number or IBAN
                    if (!oBank.accountNumber && !oBank.iban) {
                        addError(t("accountNumber") + " / " + t("iban"), t("accountOrIbanMandatory"));
                    }

                    if (oBank.iban && !QATAR_IBAN_REGEX.test(oBank.iban)) {
                        addError(t("iban"), t("invalidIban"));
                    }

                } else {
                    // empty bank section is only a warning
                    aMessages.push({
                        Severity: "W",
                        Field: t("bankDetails"),
                        Message: t("noBankDetailsWarning")
                    });
                }

                // =====================================================
                // 8. COMMUNICATION
                // =====================================================

                var oComm = this._getCommState();

                if (!oComm.mobile) {
                    addError(this._getCommLabel("Mobile"), t("mobileMandatory"));
                } else if (!PHONE_REGEX.test(oComm.mobile)) {
                    addError(this._getCommLabel("Mobile"), t("invalidPhoneNumber"));
                }

                if (oComm.email && !EMAIL_REGEX.test(oComm.email)) {
                    addError(this._getCommLabel("Email"), t("invalidEmail"));
                }

                if (oComm.emergency && !PHONE_REGEX.test(oComm.emergency)) {
                    addError(this._getCommLabel("Emergency"), t("invalidPhoneNumber"));
                }

                // =====================================================
                // 9. CONTRACT & WORK SCHEDULE
                // =====================================================

                var oEmp = oView.getModel("employment").getData();

                this._checkCombo("workSchedule", t("workScheduleRule"), true, addError);
                this._checkCombo("timeMgmtStatus", t("timeMgmtStatus"), false, addError);

                var fPct = Number(oEmp.EmploymentPct);
                if (!(fPct >= 1 && fPct <= 100)) {
                    addError(t("employmentPct"), t("employmentPctRange"));
                }

                this._checkCombo("contractType", t("contractType"), true, addError);
                this._checkCombo("probationUnit", t("probationUnit"), false, addError);

                var sProbation = String(oEmp.ProbationPeriod || "").trim();
                if (sProbation && !/^\d{1,3}$/.test(sProbation)) {
                    addError(t("probationPeriod"), t("probationPeriodInvalid"));
                } else if (sProbation && Number(sProbation) > 0 && !oEmp.ProbationUnit) {
                    addError(t("probationUnit"), t("probationUnitMandatory"));
                }

                if (oEmp.ContractEndDate && isValidDate(oAction.EffectiveDate) &&
                    this._formatKeyDate(oEmp.ContractEndDate) <= this._formatKeyDate(oAction.EffectiveDate)) {
                    addError(t("contractEndDate"), t("contractEndAfterHire"));
                }

                // =====================================================
                // 10. DISPLAY VALIDATION RESULTS
                // =====================================================

                var oValidationModel = oView.getModel("validation");
                var aErrors = aMessages.filter(function (oMsg) {
                    return oMsg.Severity === "E";
                });
                var aWarnings = aMessages.filter(function (oMsg) {
                    return oMsg.Severity === "W";
                });

                oValidationModel.setProperty("/Messages", aMessages);

                if (bSilent) {
                    return { errors: aErrors, warnings: aWarnings };
                }

                if (aErrors.length > 0) {

                    this._setSection("validation");

                    MessageToast.show(
                        this._t("validationErrorsFound", [aErrors.length])
                    );

                } else if (aWarnings.length > 0) {

                    MessageBox.warning(
                        this._t("validationPassedWithWarnings") + "\n\n" +
                        aWarnings.map(function (oMsg) {
                            return oMsg.Message;
                        }).join("\n")
                    );

                } else {

                    MessageBox.success(
                        that._t("validationPassed")
                    );

                }

                return { errors: aErrors, warnings: aWarnings };
            },

            // Bank details

            _getBankState: function () {
                var oBankData = this.getView().getModel("bank").getData();
                var oBankKeyInput = this.byId("bankKey");
                var sTypedText = oBankKeyInput ? (oBankKeyInput.getValue() || "").trim() : "";
                var sBankKey = (oBankData.BankKey || "").trim();
                var sAccount = (oBankData.AccountNumber || "").trim();
                var sIban = this._normalizeIban(oBankData.IBAN);

                return {
                    // typed text that is not in the list
                    used: !!(sBankKey || sTypedText || sAccount || sIban),
                    bankKey: sBankKey || sTypedText,
                    // must be selected from the list
                    bankKeyValid: !!sBankKey && (!oBankKeyInput || !!oBankKeyInput.getSelectedItem()),
                    accountNumber: sAccount,
                    iban: sIban
                };
            },

            _normalizeIban: function (sIban) {
                return String(sIban || "").replace(/\s+/g, "").toUpperCase();
            },

            onBankKeyChange: function (oEvent) {
                var oComboBox = oEvent.getSource();
                var sValue = (oComboBox.getValue() || "").trim();

                if (sValue && !oComboBox.getSelectedItem()) {
                    oComboBox.setValueState("Error");
                    oComboBox.setValueStateText(this._t("invalidBankKey"));
                } else {
                    oComboBox.setValueState("None");
                }
            },

                onPayScaleTypeChange: function (oEvent) {
                var oComboBox = oEvent.getSource();
                var sValue = (oComboBox.getValue() || "").trim();

                if (sValue && !oComboBox.getSelectedItem()) {
                    oComboBox.setValueState("Error");
                    oComboBox.setValueStateText(this._t("invalidPayScaleType"));
                } else {
                    oComboBox.setValueState("None");
                }
            },

            onIbanLiveChange: function (oEvent) {
                var oInput = oEvent.getSource();
                var sIban = this._normalizeIban(oEvent.getParameter("value"));

                // no spaces, upper case
                this.getView().getModel("bank").setProperty("/IBAN", sIban);
                oInput.setValue(sIban);

                if (!sIban) {
                    oInput.setValueState("None");
                } else if (QATAR_IBAN_REGEX.test(sIban)) {
                    oInput.setValueState("Success");
                } else {
                    oInput.setValueState("Error");
                    oInput.setValueStateText(this._t("invalidIbanCount", [sIban.length]));
                }
            },
            // Communication

            _getCommLabel: function (sField) {
                var mI18n = { Mobile: "mobileNumber", Email: "email", Emergency: "emergencyNumber" };
                return this._t(mI18n[sField]);
            },

            _getCommState: function () {
                var oData = this.getView().getModel("communication").getData();
                return {
                    mobile: (oData.Mobile || "").trim(),
                    email: (oData.Email || "").trim(),
                    emergency: (oData.Emergency || "").trim()
                };
            },

            onPhoneLiveChange: function (oEvent) {
                var oInput = oEvent.getSource();
                var sDigits = String(oEvent.getParameter("value") || "").replace(/\D/g, "");

                // digits only
                if (sDigits !== oEvent.getParameter("value")) {
                    oInput.setValue(sDigits);
                }
                oInput.getBinding("value").setValue(sDigits);

                if (!sDigits) {
                    oInput.setValueState("None");
                } else if (PHONE_REGEX.test(sDigits)) {
                    oInput.setValueState("Success");
                } else {
                    oInput.setValueState("Error");
                    oInput.setValueStateText(this._t("invalidPhoneNumberCount", [sDigits.length]));
                }
            },

            onEmailChange: function (oEvent) {
                var oInput = oEvent.getSource();
                var sEmail = String(oEvent.getParameter("value") || "").trim();

                if (sEmail && !EMAIL_REGEX.test(sEmail)) {
                    oInput.setValueState("Error");
                    oInput.setValueStateText(this._t("invalidEmail"));
                } else {
                    oInput.setValueState("None");
                }
            },

            // Contract & Work Schedule

            _onEnterContractSchedule: function () {
                this._preselectDefaultContractType();
                this._loadWorkSchedules();
            },

            // select default contract type
            _preselectDefaultContractType: function () {
                var oEmpModel = this.getView().getModel("employment");

                if (this._bContractTypeDefaulted || oEmpModel.getProperty("/ContractType")) {
                    return;
                }
                this._bContractTypeDefaulted = true;

                this.getOwnerComponent().getModel().read("/ContractTypeSet", {
                    success: function (oData) {
                        var oDefault = (oData.results || []).filter(function (oRow) {
                            return oRow.IsDefault;
                        })[0];
                        if (oDefault && !oEmpModel.getProperty("/ContractType")) {
                            oEmpModel.setProperty("/ContractType", oDefault.Code);
                        }
                    },
                    error: function () {
                        this._bContractTypeDefaulted = false;
                    }.bind(this)
                });
            },

            _formatKeyDate: function (vDate) {
                if (!vDate) {
                    return "";
                }
                var oDate = vDate instanceof Date ? vDate : new Date(vDate);
                if (isNaN(oDate.getTime())) {
                    return "";
                }
                var sMonth = String(oDate.getMonth() + 1).padStart(2, "0");
                var sDay = String(oDate.getDate()).padStart(2, "0");
                return String(oDate.getFullYear()) + sMonth + sDay;
            },

            // reload rules only when org data or hire date changed
            _loadWorkSchedules: function () {
                var oView = this.getView();
                var oEmpModel = oView.getModel("employment");
                var oOrg = oView.getModel("organization").getData();
                var oAction = oView.getModel("action").getData();

                var mFilter = {
                    Werks: oOrg.PersonnelArea,
                    Btrtl: oOrg.PersonnelSubarea,
                    Persg: oOrg.EmployeeGroup,
                    Persk: oOrg.EmployeeSubgroup,
                    KeyDate: this._formatKeyDate(oAction.EffectiveDate)
                };

                if (!mFilter.Werks || !mFilter.Btrtl || !mFilter.Persk) {
                    oEmpModel.setProperty("/MissingOrgData", true);
                    oEmpModel.setProperty("/Rules", []);
                    oEmpModel.setProperty("/RulesKey", "");
                    this._updateWorkHours();
                    return;
                }
                oEmpModel.setProperty("/MissingOrgData", false);

                var sKey = [mFilter.Werks, mFilter.Btrtl, mFilter.Persg, mFilter.Persk, mFilter.KeyDate].join("|");
                if (sKey === oEmpModel.getProperty("/RulesKey")) {
                    return;
                }

                var aFilters = Object.keys(mFilter).filter(function (sName) {
                    return !!mFilter[sName];
                }).map(function (sName) {
                    return new sap.ui.model.Filter(sName, sap.ui.model.FilterOperator.EQ, mFilter[sName]);
                });

                var oSection = this.byId("contractScheduleSection");
                oSection.setBusy(true);

                this.getOwnerComponent().getModel().read("/WorkScheduleSet", {
                    filters: aFilters,
                    success: function (oData) {
                        var aRules = oData.results || [];
                        var sCurrent = oEmpModel.getProperty("/WorkSchedule");

                        oEmpModel.setProperty("/Rules", aRules);
                        oEmpModel.setProperty("/RulesKey", sKey);

                        // clear selection if it is not in the new list
                        var bStillValid = aRules.some(function (oRule) {
                            return oRule.Code === sCurrent;
                        });
                        if (!bStillValid) {
                            oEmpModel.setProperty("/WorkSchedule", aRules.length === 1 ? aRules[0].Code : "");
                        }

                        this._updateWorkHours();
                        oSection.setBusy(false);
                    }.bind(this),
                    error: function (oError) {
                        oSection.setBusy(false);
                        this._handleODataError(oError);
                    }.bind(this)
                });
            },

            _getSelectedRule: function () {
                var oEmpModel = this.getView().getModel("employment");
                var sCode = oEmpModel.getProperty("/WorkSchedule");

                return (oEmpModel.getProperty("/Rules") || []).filter(function (oRule) {
                    return oRule.Code === sCode;
                })[0] || null;
            },

            // hours = rule hours * percentage / 100
            _updateWorkHours: function () {
                var oEmpModel = this.getView().getModel("employment");
                var oRule = this._getSelectedRule();
                var fPct = Number(oEmpModel.getProperty("/EmploymentPct"));

                var fnScale = function (vHours) {
                    if (!oRule || vHours === undefined || vHours === null || vHours === "" || !(fPct > 0)) {
                        return "";
                    }
                    return (Number(vHours) * fPct / 100).toFixed(2);
                };

                oEmpModel.setProperty("/DailyHours", fnScale(oRule && oRule.DailyHours));
                oEmpModel.setProperty("/WeeklyHours", fnScale(oRule && oRule.WeeklyHours));
                oEmpModel.setProperty("/MonthlyHours", fnScale(oRule && oRule.MonthlyHours));
            },

            // TODO: refresh wage types table (service 11)
            _refreshWageTypes: function () {
            },

            // value must be selected from the list
            onComboValidate: function (oEvent) {
                var oComboBox = oEvent.getSource();
                var sValue = (oComboBox.getValue() || "").trim();

                if (sValue && !oComboBox.getSelectedItem()) {
                    oComboBox.setValueState("Error");
                    oComboBox.setValueStateText(this._t("selectFromList"));
                } else {
                    oComboBox.setValueState("None");
                }
            },

            onWorkScheduleChange: function (oEvent) {
                this.onComboValidate(oEvent);
                this._updateWorkHours();
                this._refreshWageTypes();
            },

            onEmploymentPctChange: function () {
                this._updateWorkHours();
                this._refreshWageTypes();
            },

            onProbationPeriodLiveChange: function (oEvent) {
                var oInput = oEvent.getSource();
                var sDigits = String(oEvent.getParameter("value") || "").replace(/\D/g, "");

                if (sDigits !== oEvent.getParameter("value")) {
                    oInput.setValue(sDigits);
                }
                oInput.getBinding("value").setValue(sDigits);
            },

            // check required combobox
            _checkCombo: function (sId, sLabel, bRequired, fnAddError) {
                var oComboBox = this.byId(sId);
                if (!oComboBox) {
                    return;
                }
                var sTyped = (oComboBox.getValue() || "").trim();
                var sKey = oComboBox.getSelectedKey();

                if (sTyped && !oComboBox.getSelectedItem()) {
                    fnAddError(sLabel, this._t("selectFromList"));
                } else if (bRequired && !sKey) {
                    fnAddError(sLabel, this._t("fieldMandatory", [sLabel]));
                }
            },

            _buildHiringActionPayload: function () {

                var oView = this.getView();

                var oAction = oView.getModel("action").getData();
                var oPersonal = oView.getModel("personal").getData();
                var oOrganization = oView.getModel("organization").getData();
                var oAddress = oView.getModel("address").getData();
                var oEducation = oView.getModel("education").getData();
                var oAttachments = oView.getModel("attachments").getData();
                var oPayments   = oView.getModel("payments").getData();

                // Exclude UI-only Wives property from PersonalData
                var oPersonalData = Object.assign({}, oPersonal);
                delete oPersonalData.Wives;

                // Exclude browser File objects from JSON payload
                var aAttachments = (oAttachments.Attachments || []).map(function (oFile) {
                    return {
                        DocId: oFile.DocId,
                        SubfolderId: oFile.SubfolderId,
                        //Description: oFile.Description,
                        FileName: oFile.FileName
                        //Required: oFile.Required
                    };
                });

                // aAttachments.forEach(function (oAttachment, i) {
                //     oAttachment.Sequence = i + 1;
                // });

                return Object.assign({}, {
                    ActionType: oAction.ActionType,
                    ActionReason: oAction.ActionReason,
                    EffectiveDate: oAction.EffectiveDate,
                    QID: oAction.QID,
                    FirstHiringDate: oAction.FirstHiringDate,
                    QIDExpiryDate: oAction.QIDExpiryDate,
                    PersonalData: oPersonalData,
                    OrganizationData: oOrganization,
                    AddressData: oAddress,
                    SpouseSet: oPersonal.Wives || [],
                    EducationSet: oEducation.Educations || [],
                    AttachmentsSet: aAttachments,
                    PaymentSet: (oPayments.Items || []).map(function (oPayment) {
                        return {
                            Type: oPayments.Type,
                            Area: oPayments.Area,
                            Group: oPayments.Group,
                            Level: oPayments.Level,

                            WageType: oPayment.WageType,
                            WageTypeText: oPayment.WageTypeText,
                            Percentage: oPayment.Percentage,
                            Amount: oPayment.Amount,
                            Currency: oPayment.Currency
                        };
                    })
                },
                SEND_BANK_DATA ? { BankData: this._buildBankPayload() } : {},
                SEND_COMM_DATA ? { CommData: this._buildCommPayload() } : {},
                this._buildContractSchedulePayload());
            },

            _buildBankPayload: function () {
                var oBank = this._getBankState();

                return {
                    BankKey: oBank.used ? oBank.bankKey : "",
                    AccountNumber: oBank.used ? oBank.accountNumber : "",
                    IBAN: oBank.used ? oBank.iban : ""
                };
            },

            // empty values are filled by backend defaults
            _buildContractSchedulePayload: function () {
                var oEmp = this.getView().getModel("employment").getData();
                var fPct = Number(oEmp.EmploymentPct);

                return {
                    WorkScheduleData: {
                        WorkSchedule: oEmp.WorkSchedule || "",
                        TimeMgmtStatus: oEmp.TimeMgmtStatus || "",
                        // decimal is sent as string
                        EmploymentPct: fPct > 0 ? fPct.toFixed(2) : null
                    },
                    ContractData: {
                        ContractType: oEmp.ContractType || "",
                        ProbationPeriod: String(oEmp.ProbationPeriod || "").trim(),
                        ProbationUnit: oEmp.ProbationUnit || "",
                        ContractEndDate: oEmp.ContractEndDate || null
                    }
                };
            },

            _buildCommPayload: function () {
                var oComm = this._getCommState();

                return {
                    Mobile: oComm.mobile,
                    Email: oComm.email,
                    Emergency: oComm.emergency
                };
            },


            onCreate: function () {
                var oResult = this.onValidate(null, true);

                if (oResult.errors.length > 0) {
                    this._setSection("validation");
                    sap.m.MessageBox.error(
                        this._t("cannotSubmitReviewValidation")
                    );
                    return;
                }

                // ask before create if there are warnings
                if (oResult.warnings.length > 0) {
                    sap.m.MessageBox.warning(
                        oResult.warnings.map(function (oMsg) {
                            return oMsg.Message;
                        }).join("\n") + "\n\n" + this._t("continueQuestion"),
                        {
                            actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
                            emphasizedAction: sap.m.MessageBox.Action.OK,
                            onClose: function (sAction) {
                                if (sAction === sap.m.MessageBox.Action.OK) {
                                    this._submitRequest();
                                }
                            }.bind(this)
                        }
                    );
                    return;
                }

                this._submitRequest();
            },

            _submitRequest: async function () {
                var oView = this.getView();
                var oModel = this.getOwnerComponent().getModel();

                // 1. Upload binaries and receive DOC_IDs
                oView.setBusy(true);
                try {
                    await this._uploadPendingAttachments();
                } catch (oUploadError) {
                    oView.setBusy(false);
                    sap.m.MessageBox.error(oUploadError.message, {
                        title: this._t("backendError")
                    });
                    return;
                }

                // 2. Build the deep-insert payload
                var oPayload = this._buildHiringActionPayload();
                oPayload.EffectiveDate =
                    this._formatDateForOData(oPayload.EffectiveDate);

                oPayload.FirstHiringDate =
                    this._formatDateForOData(oPayload.FirstHiringDate);

                oPayload.QIDExpiryDate =
                    this._formatDateForOData(oPayload.QIDExpiryDate);

                oPayload.PersonalData.DateOfBirth =
                    this._formatDateForOData(oPayload.PersonalData.DateOfBirth);

                oPayload.ContractData.ContractEndDate =
                    this._formatDateForOData(oPayload.ContractData.ContractEndDate);

                oPayload.EducationSet.forEach(function (oEducation) {
                    oEducation.StartDate =
                        this._formatDateForOData(oEducation.StartDate);

                    oEducation.EndDate =
                        this._formatDateForOData(oEducation.EndDate);
                }, this);

                // 3. Create
                oModel.create("/PersonnelActionSet", oPayload, {

                    success: function (oData) {

                        oView.setBusy(false);

                        sap.m.MessageBox.success(
                            this._t("hiringActionCreated") + "\n" + this._t("requestId") + ": " +
                            oData.RequestId
                        );

                    }.bind(this),

                    error: function (oError) {

                        oView.setBusy(false);

                        this._handleODataError(oError);

                    }.bind(this)

                });
            },
            ///////////////////review part//////////////////////////



    _getSelectDescription: function (sControlId) {
        var oSelect = this.byId(sControlId);

            _getEducationSelectText: function (sContextPath, sProperty) {
                return this._getRepeatedSelectText("educationsContainer", "education", sContextPath, sProperty);
            },

            // select text inside repeated panels (education / wives)
            _getRepeatedSelectText: function (sContainerId, sModelName, sContextPath, sProperty) {
                var oContainer = this.byId(sContainerId);

        var oSelectedItem = oSelect.getSelectedItem();

        return oSelectedItem ? oSelectedItem.getText() : "";
    },

                    var oContext = oControl.getBindingContext(sModelName);

                    if (!oContext || oContext.getPath() !== sContextPath) {
                        return false;
                    }

        var oDate = vDate instanceof Date ? vDate : new Date(vDate);

        if (isNaN(oDate.getTime())) {
            return "";
        }

        var iDay = String(oDate.getDate()).padStart(2, "0");
        var iMonth = String(oDate.getMonth() + 1).padStart(2, "0");

        return iDay + "." + iMonth + "." + oDate.getFullYear();
    },

    _getEducationSelectText: function (sContextPath, sProperty) {
        var oContainer = this.byId("educationsContainer");

        if (!oContainer) {
            return "";
        }

        var aControls = oContainer.findAggregatedObjects(true, function (oControl) {
            if (!oControl.isA("sap.m.Select")) {
                return false;
            }

            var oContext = oControl.getBindingContext("education");
           if (!oContext || oContext.getPath() !== sContextPath) {
                return false;
            }

                var aWives = oPersonal.MaritalStatus === "1" ? (oPersonal.Wives || []) : [];
                var aEducations = oEducation.Educations || [];
                var aFiles = oAttachments.Attachments || [];

                var aSpouseCards = aWives.map(function (oWife, i) {

                    var aRows = [
                        { Label: this._t("reviewFirstName"), Value: oWife.SpouseFirstName },
                        { Label: this._t("reviewLastName"), Value: oWife.SpouseLastName },
                        {
                            Label: this._t("reviewNationality"),
                            Value: this._getRepeatedSelectText("wivesContainer", "personal", "/Wives/" + i, "SpouseNationality") ||
                                oWife.SpouseNationality
                        },
                        { Label: this._t("reviewBirthDate"), Value: this._formatReviewDate(oWife.SpouseBirthDate) },
                        { Label: this._t("reviewMarriedSince"), Value: this._formatReviewDate(oPersonal.MarriedSince) }
                    ];

                    if (oWife.SpouseNationality === "QA") {
                        aRows.push(
                            { Label: this._t("reviewQID"), Value: oWife.SpouseQID },
                            { Label: this._t("reviewQIDExpiryDate"), Value: this._formatReviewDate(oWife.SpouseQIDExpDate) }
                        );
                    }
           

            var oBinding = oControl.getBinding("selectedKey");

            return oBinding &&
                oBinding.getPath().split("/").pop() === sProperty;
        });

        if (!aControls.length) {
            return "";
        }

        var oItem = aControls[0].getSelectedItem();

        return oItem ? oItem.getText() : "";
    },

            _refreshReviewSummary: function () {

                var oView = this.getView();

                var oAction = oView.getModel("action").getData();
                var oPersonal = oView.getModel("personal").getData();
                var oOrganization = oView.getModel("organization").getData();
                var oAddress = oView.getModel("address").getData();
                var oEducation = oView.getModel("education").getData();
                var oAttachments = oView.getModel("attachments").getData();

                var aWives = oPersonal.MaritalStatus === "1" ? (oPersonal.Wives || []) : [];
                var aEducations = oEducation.Educations || [];
                var aFiles = oAttachments.Attachments || [];

                var aSpouseCards = aWives.map(function (oWife, i) {

                    var aRows = [
                        { Label: this._t("reviewFirstName"), Value: oWife.SpouseFirstName },
                        { Label: this._t("reviewLastName"), Value: oWife.SpouseLastName },
                        {
                            Label: this._t("reviewNationality"),
                            Value: this._getRepeatedSelectText("wivesContainer", "personal", "/Wives/" + i, "SpouseNationality") ||
                                oWife.SpouseNationality
                        },
                        { Label: this._t("reviewBirthDate"), Value: this._formatReviewDate(oWife.SpouseBirthDate) },
                        { Label: this._t("reviewMarriedSince"), Value: this._formatReviewDate(oPersonal.MarriedSince) }
                    ];

                    if (oWife.SpouseNationality === "QA") {
                        aRows.push(
                            { Label: this._t("reviewQID"), Value: oWife.SpouseQID },
                            { Label: this._t("reviewQIDExpiryDate"), Value: this._formatReviewDate(oWife.SpouseQIDExpDate) }
                        );
                    }

                    return {
                        Title: this._t("wifeNumber", [i + 1]),
                        Rows: aRows
                    };

                }, this);

                var aEducationCards = aEducations.map(function (oEdu, i) {

                    var sPath = "/Educations/" + i;

                    return {
                        Title: this._t("educationNumber", [i + 1]),
                        Rows: [
                            { Label: this._t("reviewEducationalInstitution"), Value: oEdu.EducationalInstitution },
                            {
                                Label: this._t("reviewStudyType"),
                                Value: this._getEducationSelectText(sPath, "StudyType")
                            },
                            {
                                Label: this._t("reviewBranchofStudy"),
                                Value: this._getEducationSelectText(sPath, "BranchOfStudy")
                            },
                            {
                                Label: this._t("reviewCertificate"),
                                Value: this._getEducationSelectText(sPath, "Certificate")
                            },
                            { Label: this._t("reviewStartDate"), Value: this._formatReviewDate(oEdu.StartDate) },
                            { Label: this._t("reviewEndDate"), Value: this._formatReviewDate(oEdu.EndDate) }
                        ]
                    };

                }, this);

                var aAttachmentRows = aFiles.map(function (oFile) {
                    return {
                        Label: oFile.FolderText || oFile.SubfolderText || oFile.SubfolderId,
                        Value: oFile.FileName || this._t("notUploaded"),
                        Uploaded: !!oFile.FileName
                    };
                }, this);

                var aPersonalRows = [
                    { Label: this._t("reviewTitle"), Value: this._getSelectDescription("titleSelect") },
                    { Label: this._t("reviewCountryofBirth"), Value: this._getSelectDescription("countryOfBirthSelect") },
                    { Label: this._t("reviewMotherTongue"), Value: this._getSelectDescription("motherTongueSelect") },
                    { Label: this._t("reviewReligion"), Value: this._getSelectDescription("religionSelect") },
                    { Label: this._t("reviewMaritalStatus"), Value: this._getSelectDescription("maritalStatusSelect") },
                    { Label: this._t("reviewHousingAllowanceCategory"), Value: this._getSelectDescription("housingAllowanceCategory") },
                    { Label: this._t("reviewNumberofChildren"), Value: oPersonal.NumberOfChildren },
                    { Label: this._t("reviewMilitaryAssignment"), Value: oPersonal.MilitaryAssignment ? this._t("yes") : this._t("no") },
                    { Label: this._t("reviewFamilyResidesinQatar"), Value: oPersonal.FamilyResidesInQatar ? this._t("yes") : this._t("no") }
                ];

                if (oPersonal.MaritalStatus === "1") {
                    aPersonalRows.push({
                        Label: this._t("reviewMarriedSince"),
                        Value: this._formatReviewDate(oPersonal.MarriedSince)
                    });
                }

                var oMinistry = oAction.MinistryData || {};

                var oBank = this._getBankState();
                var sNotProvided = this._t("notProvided");
                var aBankRows = oBank.used ? [
                    { Label: this._t("reviewBank"), Value: this._getSelectDescription("bankKey") || oBank.bankKey || sNotProvided },
                    { Label: this._t("reviewAccountNumber"), Value: oBank.accountNumber || sNotProvided },
                    { Label: this._t("reviewIBAN"), Value: oBank.iban || sNotProvided }
                ] : [];

                var oComm = this._getCommState();
                var oEmpData = this.getView().getModel("employment").getData();
                var sHoursText = oEmpData.DailyHours ?
                    this._t("hoursSummary", [oEmpData.DailyHours, oEmpData.WeeklyHours, oEmpData.MonthlyHours]) :
                    sNotProvided;
                var aScheduleRows = [
                    { Label: this._t("workScheduleRule"), Value: this._getSelectDescription("workSchedule") || oEmpData.WorkSchedule || sNotProvided },
                    { Label: this._t("timeMgmtStatus"), Value: this._getSelectDescription("timeMgmtStatus") || oEmpData.TimeMgmtStatus || sNotProvided },
                    { Label: this._t("employmentPct"), Value: oEmpData.EmploymentPct ? oEmpData.EmploymentPct + " %" : sNotProvided },
                    { Label: this._t("workingHours"), Value: sHoursText }
                ];
                var sProbationText = oEmpData.ProbationPeriod ?
                    oEmpData.ProbationPeriod + " " + (this._getSelectDescription("probationUnit") || oEmpData.ProbationUnit) :
                    sNotProvided;
                var aContractRows = [
                    { Label: this._t("contractType"), Value: this._getSelectDescription("contractType") || oEmpData.ContractType || sNotProvided },
                    { Label: this._t("probationPeriod"), Value: sProbationText },
                    { Label: this._t("contractEndDate"), Value: oEmpData.ContractEndDate ? this._formatReviewDate(oEmpData.ContractEndDate) : sNotProvided }
                ];

                var aCommRows = [
                    { Label: this._getCommLabel("Mobile"), Value: oComm.mobile || sNotProvided },
                    { Label: this._getCommLabel("Email"), Value: oComm.email || sNotProvided },
                    { Label: this._getCommLabel("Emergency"), Value: oComm.emergency || sNotProvided }
                ];

                var oSummary = {
                    ActionRows: [
                        { Label: this._t("reviewActionType"), Value: this._getSelectDescription("actionType") },
                        { Label: this._t("reviewActionReason"), Value: this._getSelectDescription("actionReason") },
                        { Label: this._t("reviewEffectiveDate"), Value: this._formatReviewDate(oAction.EffectiveDate) },
                        { Label: this._t("reviewQID"), Value: oAction.QID },
                        { Label: this._t("reviewFirstHiringDate"), Value: this._formatReviewDate(oAction.FirstHiringDate) },
                        { Label: this._t("reviewQIDExpiryDate"), Value: this._formatReviewDate(oAction.QIDExpiryDate) }
                    ],

                    MinistryRows: [
                        { Label: this._t("reviewEnglishName"), Value: oMinistry.ENG_NAME1 },
                        { Label: this._t("reviewArabicName"), Value: oMinistry.ARB_NAME1 },
                        { Label: this._t("reviewNationality"), Value: oMinistry.NationalityText },
                        { Label: this._t("reviewGender"), Value: oMinistry.GenderText },
                        { Label: this._t("reviewDateofBirth"), Value: oMinistry.BIRTH_DATE_STR }
                    ],

                    PersonalRows: aPersonalRows,
                    Spouses: aSpouseCards,

                    OrganizationRows: [
                        { Label: this._t("reviewPersonnelArea"), Value: oOrganization.PersonnelArea },
                        { Label: this._t("reviewPersonnelSubarea"), Value: oOrganization.PersonnelSubareaText || oOrganization.PersonnelSubarea },
                        { Label: this._t("reviewPosition"), Value: oOrganization.PositionName || oOrganization.Position },
                        { Label: this._t("reviewOrganizationalUnit"), Value: oOrganization.OrgUnitName || oOrganization.OrgUnit },
                        { Label: this._t("reviewJob"), Value: oOrganization.JobName || oOrganization.Job },
                        { Label: this._t("reviewJobCategory"), Value: oOrganization.JobCategoryName || oOrganization.JobCategory },
                        { Label: this._t("reviewEmployeeGroup"), Value: oOrganization.EmployeeGroupName || oOrganization.EmployeeGroup },
                        { Label: this._t("reviewEmployeeSubgroup"), Value: oOrganization.EmployeeSubgroupName || oOrganization.EmployeeSubgroup }
                    ],

                    AddressRows: [
                        { Label: this._t("reviewAddressType"), Value: this._getSelectDescription("addressType") },
                        { Label: this._t("reviewStreetandHouseNo"), Value: oAddress.StreetHouseNo },
                        { Label: this._t("reviewPostalCode"), Value: oAddress.PostalCode },
                        { Label: this._t("reviewCity"), Value: oAddress.City },
                        { Label: this._t("reviewCountry"), Value: this._getSelectDescription("country") },
                        { Label: this._t("reviewCompanyHousing"), Value: oAddress.CompanyHousing ? this._t("yes") : this._t("no") }
                    ],

                    CompanyHousingRows: oAddress.CompanyHousing ? [
                        { Label: this._t("reviewFurnitureType"), Value: this._getSelectDescription("furnitureType") },
                        { Label: this._t("reviewRANumber"), Value: oAddress.RANumber },
                        { Label: this._t("reviewSpouseStayinginCompanyHouse"), Value: oAddress.SpouseStayingInCompanyHouse ? this._t("yes") : this._t("no") },
                        { Label: this._t("reviewKahramaaNumber"), Value: oAddress.KahramaaNumber }
                    ] : [],

                    BankRows: aBankRows,
                    BankEmpty: !oBank.used,
                    CommRows: aCommRows,
                    ScheduleRows: aScheduleRows,
                    ContractRows: aContractRows,

                    Educations: aEducationCards,
                    Attachments: aAttachmentRows
                };

                var oReviewModel = oView.getModel("review");

                if (!oReviewModel) {
                    oReviewModel = new sap.ui.model.json.JSONModel({});
                    oView.setModel(oReviewModel, "review");
                }

                oReviewModel.setData(oSummary);
            }


            // onClear: function () {
            //     this.getView().getModel("action").setData({
            //         ActionType: "HIRING",
            //         ActionReason: "",
            //         EffectiveDate: null
            //     });

            //     this.getView().getModel("personal").setData({
            //         Title: "",
            //         CountryOfBirth: "",
            //         MotherTongue: "",
            //         Religion: "",
            //         MaritalStatus: ""
            //     });

            //     this.getView().getModel("organization").setData({
            //         CompanyCode: "",
            //         PersonnelArea: "",
            //         PersonnelSubarea: "",
            //         EmployeeGroup: "",
            //         EmployeeSubgroup: "",
            //         Position: "",
            //         OrgUnit: ""
            //     });

            //     this._updateActionReasons("HIRING");
            //     this._clearValidation();
            //     this._setSection("action");
            // },

            // _clearValidation: function () {
            //     this.getView()
            //         .getModel("validation")
            //         .setProperty("/Messages", []);
            // }
        }
);
});
