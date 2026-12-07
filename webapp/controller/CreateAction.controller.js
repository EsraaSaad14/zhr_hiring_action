sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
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
], function (Controller, JSONModel, MessageBox, MessageToast) {
    "use strict";

    var SECTIONS = [
        "action",
        "personal",
        "organization",
        "payments",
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
            onPersonnelSubareaValueHelp: function () {
                var oView = this.getView();

                if (!this._oPersonnelSubareaDialog) {

                    var oSearchField = new sap.m.SearchField({
                        width: "100%",
                        placeholder: this._t("searchPersonnelSubarea"),
                        liveChange: function (oEvent) {
                            var sValue = oEvent.getParameter("newValue");
                            var oBinding = oTable.getBinding("items");

                            if (!sValue) {
                                oBinding.filter([]);
                                return;
                            }

                            var aFilters = [
                                new sap.ui.model.Filter(
                                    "PersonSub",
                                    sap.ui.model.FilterOperator.Contains,
                                    sValue
                                ),
                                new sap.ui.model.Filter(
                                    "PersonArea",
                                    sap.ui.model.FilterOperator.Contains,
                                    sValue
                                ),
                                new sap.ui.model.Filter(
                                    "AreaText",
                                    sap.ui.model.FilterOperator.Contains,
                                    sValue
                                )
                            ];

                            oBinding.filter([
                                new sap.ui.model.Filter({
                                    filters: aFilters,
                                    and: false
                                })
                            ]);
                            console.log(oTable.getItems())
                        }
                    });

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

                    oTable.bindItems({
                        path: "/PersonnalAreaSet",
                        template: new sap.m.ColumnListItem({
                            type: "Active",
                            cells: [
                                new sap.m.Text({ text: "{PersonSub}" }),
                                new sap.m.Text({ text: "{PersonArea}" }),
                                new sap.m.Text({ text: "{AreaText}" })
                            ],
                            templateShareable: false
                        })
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

                                var oSelectedData =
                                    oSelectedItem.getBindingContext().getObject();

                                var oOrganizationModel =
                                    oView.getModel("organization");

                                // Update selected organizational data
                                oOrganizationModel.setProperty(
                                    "/PersonnelArea",
                                    oSelectedData.PersonSub
                                );

                                oOrganizationModel.setProperty(
                                    "/PersonnelSubarea",
                                    oSelectedData.PersonArea
                                );

                                oOrganizationModel.setProperty(
                                    "/PersonnelSubareaText",
                                    oSelectedData.AreaText
                                );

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

                    oView.addDependent(this._oPersonnelSubareaDialog);
                }

                this._oPersonnelSubareaDialog.open();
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
                                this._t("invalidPersonnelSubarea")
                            );

                            sap.m.MessageBox.error(
                                this._t("personnelSubareaNotExist", [sValue])
                            );

                            return;
                        }

                        if (oData.results.length > 1) {

                            that._clearPersonnelSubareaData();

                            oInput.setValueState("Error");
                            oInput.setValueStateText(
                                this._t("multiplePersonnelSubareaMatches")
                            );

                            sap.m.MessageBox.warning(
                                this._t("multiplePersonnelSubareaMatchesDetails")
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
                            this._t("unableValidatePersonnelSubarea")
                        );

                        sap.m.MessageBox.error(
                            this._t("errorValidatePersonnelSubarea")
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

                    error: function (oError) {
                        oAttachmentModel.setProperty("/Attachments", []);

                        sap.m.MessageBox.error(
                            this._t("unableLoadAttachments")
                        );
                    }
                });
            },
            /////////////////////////////////////position///////////////////////
            onPositionValue: function () {
                debugger;
                console.log("Position Value Help triggered");
                var oView = this.getView();

                if (!this._oPositionDialog) {

                    var oTable = new sap.m.Table({
                        mode: "SingleSelectLeft",
                        includeItemInSelection: true,
                        growing: true,
                        growingThreshold: 50,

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

                    oTable.bindItems({
                        path: "/PositionSet",
                        template: new sap.m.ColumnListItem({
                            key: "{PositionID}",
                            text: "{PositionName}",
                            type: "Active",
                            templateShareable: false,
                            cells: [
                                new sap.m.Text({ text: "{PositionID}" }),
                                new sap.m.Text({ text: "{PositionName}" }),
                                new sap.m.Text({ text: "{OrgUnitName}" }),
                                new sap.m.Text({ text: "{JobName}" }),
                                new sap.m.Text({ text: "{EmpGroupName}" }),
                                new sap.m.Text({ text: "{EmpSubgroupName}" })
                            ]
                        })
                    });

                    var oSearchField = new sap.m.SearchField({
                        width: "100%",
                        placeholder: this._t("searchPosition"),
                        liveChange: function (oEvent) {

                            var sValue = oEvent.getParameter("newValue").trim();
                            var oBinding = oTable.getBinding("items");

                            if (!sValue) {
                                oBinding.filter([]);
                                return;
                            }

                            var Filter = sap.ui.model.Filter;
                            var FilterOperator = sap.ui.model.FilterOperator;

                            var aFilters = [
                                new Filter("PositionID", FilterOperator.Contains, sValue),
                                new Filter("PositionName", FilterOperator.Contains, sValue),
                                new Filter("OrgUnitName", FilterOperator.Contains, sValue),
                                new Filter("JobName", FilterOperator.Contains, sValue),
                                new Filter("EmpGroupName", FilterOperator.Contains, sValue),
                                new Filter("EmpSubgroupName", FilterOperator.Contains, sValue)
                            ];

                            oBinding.filter([
                                new Filter({
                                    filters: aFilters,
                                    and: false
                                })
                            ]);
                        }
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

                                var oSelectedData =
                                    oSelectedItem.getBindingContext().getObject();

                                this._setPositionData(oSelectedData);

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

                    oView.addDependent(this._oPositionDialog);
                }

                this._oPositionDialog.open();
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
                                this._t("invalidPosition")
                            );

                            sap.m.MessageBox.error(
                                this._t("positionNotExist", [sPosition])
                            );
                        }
                    },

                    error: function () {

                        that._clearPositionData();

                        oInput.setValueState("Error");
                        oInput.setValueStateText(
                            this._t("unableValidatePosition")
                        );

                        sap.m.MessageBox.error(
                            this._t("errorValidatePosition")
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
                    }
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
                    this._loadPayments();
                }
            },

            _loadPayments: function () {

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

                if (sGender === "MALE" || sGender === "M") {
                    sGenderKey = "1";
                } else if (sGender === "FEMALE" || sGender === "F") {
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
                debugger;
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
                        // debugger;
                        // Store returned ministry information
                        oActionModel.setProperty("/MinistryData", oData);
                        oActionModel.setProperty("/MinistryDataRetrieved", true);
                        that._applyTitleGenderFilter(oData.SEX);

                        sap.m.MessageToast.show(
                            that._t("ministryDataRetrieved")
                        );

                        oView.setBusy(false);
                    },

                    error: function (oError) {
                        oView.setBusy(false);

                        sap.m.MessageBox.error(
                            that._t("failedRetrieveMinistryData")
                        );
                    }
                });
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
                var iSelectedIndex = oEvent.getSource().getSelectedIndex();
                var oPersonalModel = this.getView().getModel("personal");

                oPersonalModel.setProperty("/SpouseNationalityIndex", iSelectedIndex);

                if (iSelectedIndex !== 0) {
                    oPersonalModel.setProperty("/SpouseQID", "");
                }
            },
            onValidate: function () {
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
                if (aMissing.length > 0) {
                    addError(
                        "Attachments",
                        that._t("uploadMandatoryDocuments") +
                        aMissing.join("\n")
                    );
                };


                // =====================================================
                // 1. ACTION INFORMATION
                // =====================================================

                if (!oAction.MinistryDataRetrieved) {
                    addError(
                        "Ministry Data",
                        that._t("retrieveMinistryBeforeProceeding")
                    );
                }

                if (isEmpty(oAction.ActionType)) {
                    addError("Action Type", that._t("actionTypeMandatory"));
                }

                if (isEmpty(oAction.ActionReason)) {
                    addError("Action Reason", that._t("actionReasonMandatory"));
                }

                if (!isValidDate(oAction.EffectiveDate)) {
                    addError("Effective Date", that._t("validEffectiveDate"));
                }

                if (isEmpty(oAction.QID)) {
                    addError("QID", "QID is mandatory.");
                }

                if (!isValidDate(oAction.QIDExpiryDate)) {
                    addError("QID Expiry Date", "Enter a valid QID Expiry Date.");
                }

                if (isEmpty(oOrganization.Position)) {
                    addError("Position", that._t("positionMandatory"));
                }

                // =====================================================
                // 2. PERSONAL INFORMATION
                // =====================================================

                if (isEmpty(oPersonal.Title)) {
                    addError("Title", that._t("titleMandatory"));
                }

                if (isEmpty(oPersonal.CountryOfBirth)) {
                    addError("Country of Birth", that._t("countryBirthMandatory"));
                }

                if (isEmpty(oPersonal.MotherTongue)) {
                    addError("Mother Tongue", that._t("motherTongueMandatory"));
                }

                if (isEmpty(oPersonal.Religion)) {
                    addError("Religion", that._t("religionMandatory"));
                }

                if (isEmpty(oPersonal.MaritalStatus)) {
                    addError("Marital Status", that._t("maritalStatusMandatory"));
                }

                // =====================================================
                // 3. SPOUSE INFORMATION
                // Visible only when Married
                // =====================================================

                if (oPersonal.MaritalStatus === "1") {

                    if (!isValidDate(oPersonal.MarriedSince)) {
                        addError(
                            "Married Since",
                            that._t("marriedSinceMandatory")
                        );
                    }

                    var aWives = oPersonal.Wives || [];

                    if (aWives.length === 0) {
                        addError(
                            "Spouse Information",
                            that._t("atLeastOneWife")
                        );
                    }

                    aWives.forEach(function (oWife, i) {

                        var sPrefix = "Wife " + (i + 1) + " - ";

                        if (isEmpty(oWife.SpouseFirstName)) {
                            addError(
                                sPrefix + "First Name",
                                sPrefix + "First Name is mandatory."
                            );
                        }

                        if (isEmpty(oWife.SpouseLastName)) {
                            addError(
                                sPrefix + "Last Name",
                                sPrefix + "Last Name is mandatory."
                            );
                        }

                        if (isEmpty(oWife.SpouseNationality)) {
                            addError(
                                sPrefix + "Nationality",
                                sPrefix + "Nationality is mandatory."
                            );
                        }

                        if (!isValidDate(oWife.SpouseBirthDate)) {
                            addError(
                                sPrefix + "Birth Date",
                                sPrefix + "Birth Date is mandatory."
                            );
                        }

                        // QID fields are visible only for Qatari spouses
                        if (oWife.SpouseNationality === "QA") {

                            if (isEmpty(oWife.SpouseQID)) {
                                addError(
                                    sPrefix + "QID",
                                    sPrefix + "QID is mandatory."
                                );
                            }

                            if (!isValidDate(oWife.SpouseQIDExpDate)) {
                                addError(
                                    sPrefix + "QID Expiry Date",
                                    sPrefix + "QID Expiry Date is mandatory."
                                );
                            }
                        }

                    });
                }

                // =====================================================
                // 4. ORGANIZATIONAL DATA
                // =====================================================

                if (isEmpty(oOrganization.PersonnelSubarea)) {
                    addError(
                        "Personnel Subarea",
                        that._t("personnelSubareaMandatory")
                    );
                }

                // =====================================================
                // 5. ADDRESS INFORMATION
                // =====================================================

                if (isEmpty(oAddress.AddressType)) {
                    addError("Address Type", that._t("addressTypeMandatory"));
                }

                if (isEmpty(oAddress.StreetHouseNo)) {
                    addError(
                        "Street and House No.",
                        this._t("streetHouseMandatory")
                    );
                }

                if (isEmpty(oAddress.PostalCode)) {
                    addError("Postal Code", that._t("postalCodeMandatory"));
                }

                if (isEmpty(oAddress.City)) {
                    addError("City", that._t("cityMandatory"));
                }

                if (isEmpty(oAddress.Country)) {
                    addError("Country / Region", that._t("countryRegionMandatory"));
                }

                // Company Housing additional fields
                if (oAddress.CompanyHousing === true) {

                    if (isEmpty(oAddress.FurnitureType)) {
                        addError(
                            "Furniture Type",
                            that._t("furnitureTypeMandatory")
                        );
                    }

                    if (isEmpty(oAddress.RANumber)) {
                        addError(
                            "RA Number",
                            that._t("raNumberMandatory")
                        );
                    }

                    if (isEmpty(oAddress.KahramaaNumber)) {
                        addError(
                            "Kahramaa Number",
                            that._t("kahramaaMandatory")
                        );
                    }
                }

                // =====================================================
                // 6. EDUCATION INFORMATION
                // At least one education entry is required
                // =====================================================

                var aEducations = oEducation.Educations || [];

                if (aEducations.length === 0) {

                    addError(
                        "Education",
                        that._t("atLeastOneEducation")
                    );

                } else {

                    aEducations.forEach(function (oEdu, i) {

                        var sPrefix = "Education " + (i + 1) + " - ";

                        if (isEmpty(oEdu.EducationalInstitution)) {
                            addError(
                                sPrefix + "Educational Institution",
                                sPrefix + that._t("educationalInstitutionMandatory")
                            );
                        }

                        if (isEmpty(oEdu.StudyType)) {
                            addError(
                                sPrefix + "Study Type",
                                sPrefix + that._t("studyTypeMandatory")
                            );
                        }

                        if (isEmpty(oEdu.BranchOfStudy)) {
                            addError(
                                sPrefix + "Branch of Study",
                                sPrefix + that._t("branchStudyMandatory")
                            );
                        }

                        if (isEmpty(oEdu.Certificate)) {
                            addError(
                                sPrefix + "Certificate",
                                sPrefix + that._t("certificateMandatory")
                            );
                        }

                        if (!isValidDate(oEdu.StartDate)) {
                            addError(
                                sPrefix + "Start Date",
                                sPrefix + that._t("startDateMandatory")
                            );
                        }

                        if (!isValidDate(oEdu.EndDate)) {
                            addError(
                                sPrefix + "End Date",
                                sPrefix + this._t("endDateMandatory")
                            );
                        }

                        // End date must not be before start date
                        if (
                            isValidDate(oEdu.StartDate) &&
                            isValidDate(oEdu.EndDate) &&
                            oEdu.EndDate < oEdu.StartDate
                        ) {
                            addError(
                                sPrefix + "Date Range",
                                sPrefix + that._t("endDateBeforeStartDate")
                            );
                        }

                    });
                }



                // =====================================================
                // 8. DISPLAY VALIDATION RESULTS
                // =====================================================

                var oValidationModel = oView.getModel("validation");

                oValidationModel.setProperty("/Messages", aMessages);

                if (aMessages.length > 0) {

                    this._setSection("validation");

                    MessageToast.show(
                        aMessages.length + " validation error(s) found."
                    );

                } else {

                    MessageBox.success(
                        that._t("validationPassed")
                    );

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
                    AttachmentsSet: aAttachments
                });
            },


            onCreate: async function () {
                await this.onValidate();
                var aMessages = this.getView().getModel("validation")
                    .getProperty("/Messages");

                if (aMessages.length == 0) {
                    var oView = this.getView();
                    var oModel = this.getOwnerComponent().getModel();
                    // 3. Upload binaries and receive DOC_IDs
                    await this._uploadPendingAttachments();
                    var oPayload = this._buildHiringActionPayload();
                    oPayload.EffectiveDate =
                        this._formatDateForOData(oPayload.EffectiveDate);

                    oPayload.FirstHiringDate =
                        this._formatDateForOData(oPayload.FirstHiringDate);

                    oPayload.QIDExpiryDate =
                        this._formatDateForOData(oPayload.QIDExpiryDate);

                    oPayload.PersonalData.DateOfBirth =
                        this._formatDateForOData(oPayload.PersonalData.DateOfBirth);

                    oPayload.EducationSet.forEach(function (oEducation) {
                        oEducation.StartDate =
                            this._formatDateForOData(oEducation.StartDate);

                        oEducation.EndDate =
                            this._formatDateForOData(oEducation.EndDate);
                    }, this);

                    console.log("Deep Insert Payload:", oPayload);


                    oView.setBusy(true);

                    oModel.create("/PersonnelActionSet", oPayload, {

                        success: function (oData) {

                            oView.setBusy(false);

                            sap.m.MessageBox.success(
                                this._t("hiringActionCreated") + "\n" + this._t("requestId") + ": " +
                                oData.RequestId
                            );

                            console.log("Created Request:", oData);

                        },

                        error: function (oError) {

                            oView.setBusy(false);

                            this._handleODataError(oError);

                        }.bind(this)

                    });
                } else {
                    sap.m.MessageBox.error(
                        this._t("cannotSubmitReviewValidation")
                    );

                }


            },
            ///////////////////review part//////////////////////////

            _getSelectDescription: function (sControlId) {
                var oSelect = this.byId(sControlId);

                if (!oSelect) {
                    return "";
                }

                var oSelectedItem = oSelect.getSelectedItem();

                return oSelectedItem ? oSelectedItem.getText() : "";
            },

            _formatReviewDate: function (vDate) {
                if (!vDate) {
                    return "";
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
                        { Label: this._t("reviewNationality"), Value: oWife.SpouseNationality },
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
                        Label: oFile.Description,
                        Value: oFile.FileName || this._t("notUploaded"),
                        Uploaded: !!oFile.FileName
                    };
                });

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
                        { Label: this._t("reviewNationality"), Value: oMinistry.NAT_CODE_TEXT_EN },
                        { Label: this._t("reviewGender"), Value: oMinistry.SEX },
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
